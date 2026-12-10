// One lint config for frontend/, backend/ and shared/ (MAP-13, MAP-14, MAP-15).
// Existing violations live in eslint-suppressions.json (ESLint bulk suppressions):
// new violations fail, and fixing one makes its suppression stale until pruned with
// `npm run lint:prune`. So the baseline can only shrink.
import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import reactCompiler from "eslint-plugin-react-compiler";

import matcha from "./eslint-rules/index.mjs";

const ALLOWED_NUMBERS = [0, 1, -1];
const MAX_BLOCK_DEPTH = 2;
const TEST_FILES = [
	"**/__tests__/**/*.{ts,tsx}",
	"**/*.test.{ts,tsx}",
	"**/test/**/*.{ts,tsx}",
];
const TIMER_WRAPPER = "frontend/src/utils/timers.ts";
const SHARED_TYPES_GUIDANCE =
	"Move shared types to shared/ and import them from there.";

const BACKEND_IMPORT_PATTERNS = [
	{
		group: [
			"**/backend",
			"**/backend/**",
			"@matchamap/backend",
			"@matchamap/backend/**",
		],
		message: `frontend and shared must not import backend code. ${SHARED_TYPES_GUIDANCE}`,
	},
];
const FRONTEND_IMPORT_PATTERNS = [
	{
		group: [
			"**/frontend",
			"**/frontend/**",
			"@matchamap/frontend",
			"@matchamap/frontend/**",
		],
		message: `backend and shared must not import frontend code. ${SHARED_TYPES_GUIDANCE}`,
	},
];

export default tseslint.config(
	{
		ignores: [
			"**/dist/**",
			"**/node_modules/**",
			"**/coverage/**",
			"**/.wrangler/**",
			"**/drizzle/meta/**",
			"frontend/test-results/**",
		],
	},
	js.configs.recommended,
	...tseslint.configs.recommended,
	{
		files: ["**/*.{ts,tsx,js,jsx,mjs}"],
		languageOptions: {
			ecmaVersion: "latest",
			sourceType: "module",
			globals: { ...globals.browser, ...globals.node },
			parser: tseslint.parser,
			parserOptions: { ecmaFeatures: { jsx: true } },
		},
		plugins: { matcha },
		rules: {
			"@typescript-eslint/no-unused-vars": [
				"error",
				{
					argsIgnorePattern: "^_",
					varsIgnorePattern: "^_",
					caughtErrorsIgnorePattern: "^_",
					destructuredArrayIgnorePattern: "^_",
				},
			],
			// The matcha/* rules replace the built-ins below so every message carries fix guidance.
			"@typescript-eslint/no-explicit-any": "off",
			"@typescript-eslint/no-non-null-assertion": "off",
			"@typescript-eslint/ban-ts-comment": "off",
			"matcha/no-explicit-any": "error",
			"matcha/no-non-null-assertion": "error",
			"matcha/no-ts-directives": "error",
			"matcha/disable-needs-reason": "error",
			"matcha/todo-needs-ticket": "error",
			"@typescript-eslint/explicit-module-boundary-types": "error",
			"@typescript-eslint/no-magic-numbers": [
				"error",
				{
					ignore: ALLOWED_NUMBERS,
					ignoreEnums: true,
					ignoreReadonlyClassProperties: true,
					ignoreTypeIndexes: true,
					ignoreNumericLiteralTypes: true,
				},
			],
			"max-depth": ["error", MAX_BLOCK_DEPTH],
			"prefer-const": "error",
			"no-var": "error",
		},
	},
	{
		files: ["frontend/**/*.{ts,tsx,js,jsx}"],
		plugins: {
			react,
			"react-hooks": reactHooks,
			"react-refresh": reactRefresh,
			"react-compiler": reactCompiler,
		},
		settings: { react: { version: "19.0" } },
		rules: {
			...react.configs.recommended.rules,
			...react.configs["jsx-runtime"].rules,
			...reactHooks.configs.recommended.rules,
			"react-refresh/only-export-components": [
				"error",
				{ allowConstantExport: true },
			],
			"react/function-component-definition": [
				"error",
				{
					namedComponents: "arrow-function",
					unnamedComponents: "arrow-function",
				},
			],
			"react/no-unescaped-entities": "error",
			"react/prop-types": "off", // TypeScript validates props
			"react-hooks/rules-of-hooks": "error",
			"react-hooks/exhaustive-deps": "error",
			"react-compiler/react-compiler": "error",
			"matcha/no-bare-timers": "error",
			"no-restricted-imports": ["error", { patterns: BACKEND_IMPORT_PATTERNS }],
		},
	},
	{
		files: ["backend/**/*.{ts,tsx,js,mjs}", "shared/**/*.{ts,tsx}"],
		rules: {
			"no-restricted-imports": [
				"error",
				{
					patterns: [

						...FRONTEND_IMPORT_PATTERNS,
					],
				},
			],
		},
	},
	{
		files: ["shared/**/*.{ts,tsx}"],
		rules: {
			"no-restricted-imports": [
				"error",
				{ patterns: [...BACKEND_IMPORT_PATTERNS, ...FRONTEND_IMPORT_PATTERNS] },
			],
		},
	},
	{
		files: ["**/index.ts"],
		rules: { "matcha/no-barrel-reexport": "error" },
	},
	{
		files: [TIMER_WRAPPER],
		rules: { "matcha/no-bare-timers": "off" },
	},
	{
		files: TEST_FILES,
		rules: {
			"@typescript-eslint/no-unused-vars": "error",
			"@typescript-eslint/no-magic-numbers": "off",
			"@typescript-eslint/explicit-module-boundary-types": "off",
			"matcha/no-explicit-any": "off",
			"matcha/no-bare-timers": "off",
		},
	},
);
