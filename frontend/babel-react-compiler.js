/**
 * Shared React Compiler Babel plugin config for Vite (dev/build) and Vitest.
 * @see https://react.dev/learn/react-compiler
 */
export const reactCompilerBabelPlugins = [
  [
    'babel-plugin-react-compiler',
    {
      /**
       * Compile only functions that look like components or hooks. "all" also compiles
       * anonymous callbacks such as zustand store initializers, which then call the
       * compiler runtime outside render and crash the app at startup.
       * Use "annotation" for opt-in via "use memo".
       */
      compilationMode: 'infer',
      target: '19',
    },
  ],
]
