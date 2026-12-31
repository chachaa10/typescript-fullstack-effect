import { mkdir } from "node:fs/promises";
import { junitReport, projectFiles, projectGraph } from "archunit";
import { GENERATED_FILES } from "../config/generated";

await mkdir("reports", { recursive: true });
const generated = [...GENERATED_FILES];

await junitReport({
  name: "Architecture",
  outputPath: "reports/archunit-junit.xml",
  failOnViolation: true,
})
  .add(
    "no cycles",
    projectFiles().inFolder("src/**", { except: generated }).should().haveNoCycles(),
  )
  .add(
    "shared kernel independent of modules",
    projectFiles().inFolder("src/shared/**").shouldNot().dependOnFiles().inFolder("src/backend/**"),
  )
  .export();

await projectGraph().collapseToFolderDepth(2).exportAsMermaid("reports/dependency-graph.mmd");

console.log("Wrote reports/archunit-junit.xml and reports/dependency-graph.mmd");
