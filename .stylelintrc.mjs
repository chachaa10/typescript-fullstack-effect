/** @type {import("stylelint").Config} */
export default {
  extends: ["stylelint-config-standard", "@dreamsicle.io/stylelint-config-tailwindcss"],
  rules: {
    "custom-property-empty-line-before": null,
    "no-descending-specificity": null,
  },
};
