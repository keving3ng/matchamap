// Local lint rules for the slop-proofing checks (MAP-13, MAP-14, MAP-15).
// Every message says what to do instead, not only what is wrong.

const TICKET_ID_PATTERN = /\b[A-Z][A-Z0-9]*-\d+\b/;
const TS_DIRECTIVE_PATTERN =
	/^\s*(?:\/\s*)?@ts-(ignore|expect-error|nocheck)\b/;
const ESLINT_DISABLE_PATTERN = /^\s*eslint-disable(?:-next-line|-line)?\b/;
const ESLINT_REASON_SEPARATOR = " -- ";
const UNFINISHED_WORK_PATTERN = /\b(TODO|FIXME|HACK)\b|\bfor now\b|\btemporar/i;

// Rules built from one AST selector: the message is the fix guidance.
function selectorRule(selector, message) {
	return {
		meta: { type: "problem", schema: [], messages: { banned: message } },
		create(context) {
			return {
				[selector](node) {
					context.report({ node, messageId: "banned" });
				},
			};
		},
	};
}

function commentRule({ messageId, message, isProblem }) {
	return {
		meta: { type: "problem", schema: [], messages: { [messageId]: message } },
		create(context) {
			return {
				Program() {
					for (const comment of context.sourceCode.getAllComments()) {
						if (isProblem(comment.value)) {
							context.report({ loc: comment.loc, messageId });
						}
					}
				},
			};
		},
	};
}

function hasReasonAndTicket(commentText) {
	const separatorIndex = commentText.indexOf(ESLINT_REASON_SEPARATOR);
	if (separatorIndex === -1) return false;
	return TICKET_ID_PATTERN.test(
		commentText.slice(separatorIndex + ESLINT_REASON_SEPARATOR.length),
	);
}

const rules = {
	"no-explicit-any": selectorRule(
		"TSAnyKeyword",
		"Do not use `any`. Use `unknown` and narrow it, or define the proper type (shared API shapes belong in shared/types).",
	),
	"no-non-null-assertion": selectorRule(
		"TSNonNullExpression",
		"Do not use the non-null assertion `!`. Use optional chaining, or a type guard or early return that proves the value exists.",
	),
	"no-bare-timers": selectorRule(
		":matches(CallExpression[callee.name=/^(setTimeout|setInterval)$/], CallExpression[callee.property.name=/^(setTimeout|setInterval)$/])",
		"Do not use timers to wait for state. Use an effect dependency, an event, or the helpers in frontend/src/utils/timers.ts.",
	),
	"no-barrel-reexport": selectorRule(
		":matches(ExportAllDeclaration, ExportNamedDeclaration[source])",
		"Do not re-export from an index.ts barrel. Import directly from the file that defines the symbol, and delete the re-export.",
	),
	"no-ts-directives": commentRule({
		messageId: "tsDirective",
		message:
			"Do not use @ts-ignore, @ts-expect-error or @ts-nocheck. Fix the underlying type error: narrow with a type guard, or define the proper type.",
		isProblem: (text) => TS_DIRECTIVE_PATTERN.test(text),
	}),
	"disable-needs-reason": commentRule({
		messageId: "disableNeedsReason",
		message:
			"An eslint-disable comment needs a reason and a ticket id. Write `eslint-disable-next-line rule-name -- why this is safe, MAP-123`, or fix the code instead.",
		isProblem: (text) =>
			ESLINT_DISABLE_PATTERN.test(text) && !hasReasonAndTicket(text),
	}),
	"todo-needs-ticket": commentRule({
		messageId: "todoNeedsTicket",
		message:
			'Unfinished-work comments (TODO, FIXME, HACK, "for now", "temporary") need a ticket id such as MAP-123 in the same comment. Finish the work, or file a Workbench ticket and cite it.',
		isProblem: (text) =>
			UNFINISHED_WORK_PATTERN.test(text) && !TICKET_ID_PATTERN.test(text),
	}),
};

export default { rules };
