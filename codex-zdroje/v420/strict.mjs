import current from "./eslint.config.mjs";
import js from "@eslint/js";
let additional=Object.fromEntries("no-empty-pattern no-duplicate-imports no-misleading-character-class no-multi-str no-new-func no-obj-calls no-promise-executor-return no-proto no-return-assign no-script-url no-self-compare no-shadow-restricted-names no-sparse-arrays no-throw-literal no-unassigned-vars no-unmodified-loop-condition no-unused-expressions no-useless-call no-useless-concat no-var no-with no-eval no-implied-eval no-alert no-array-constructor no-iterator no-lone-blocks no-new-wrappers".split(" ").map(x=>[x,"error"]));
export default [js.configs.recommended,...current,{rules:additional}];
