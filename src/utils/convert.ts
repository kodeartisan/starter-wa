export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onloadend = function () {
      resolve(reader.result as string)
    }
    reader.onabort = reject
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
}

export default {
  blobToBase64,
}
