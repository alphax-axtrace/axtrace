/* ======================================================================
   src/lib/cruDocuments/fileToBase64.ts
   ====================================================================== */

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onerror = () => {
      reject(
        new Error("DOCUMENT_UPLOAD_FILE_READ_FAILED"),
      );
    };

    reader.onload = () => {
      const result = reader.result;

      if (typeof result !== "string") {
        reject(
          new Error("DOCUMENT_UPLOAD_INVALID_FILE_READ_RESULT"),
        );
        return;
      }

      const [, base64 = ""] = result.split(",");

      if (!base64) {
        reject(
          new Error("DOCUMENT_UPLOAD_EMPTY_FILE"),
        );
        return;
      }

      resolve(base64);
    };

    reader.readAsDataURL(file);
  });
}