import { mkdirSync, copyFileSync } from "node:fs";
const dir = "public/reader";
mkdirSync(dir, { recursive: true });
for (const lang of ["eng", "msa"])
  copyFileSync(
    `node_modules/@tesseract.js-data/${lang}/4.0.0_best_int/${lang}.traineddata.gz`,
    `${dir}/${lang}.traineddata.gz`,
  );
for (const name of ["worker.min.js", "tesseract-core-lstm.wasm.js"])
  copyFileSync(
    "node_modules/" +
      (name.startsWith("worker")
        ? "tesseract.js/dist/"
        : "tesseract.js-core/") +
      name,
    dir + "/" + name,
  );
