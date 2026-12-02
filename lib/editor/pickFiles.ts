const ACCEPT = "image/*,.heic,.heif";

/**
 * Opens the system photo picker. Must be called from a user gesture (tap, click, key).
 * The input is added to the page while open because iOS Safari needs that to report the choice.
 */
export function pickPhotoFiles(
  onFiles: (files: File[]) => void,
  { multiple = true } = {},
) {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = ACCEPT;
  input.multiple = multiple;
  input.hidden = true;
  const cleanup = () => input.remove();
  input.addEventListener(
    "change",
    () => {
      onFiles([...(input.files ?? [])]);
      cleanup();
    },
    { once: true },
  );
  input.addEventListener("cancel", cleanup, { once: true });
  document.body.append(input);
  input.click();
}
