// src/utils/convert.ts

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

// ++ ADDED: Function to convert a Base64 string back to a Blob
// This function is crucial for restoring files (like images or videos) from the backup.
export function base64ToBlob(base64: string, contentType: string = ''): Blob {
  // Decode the Base64 string, removing the data URI scheme if it exists
  const byteCharacters = atob(base64.split(',')[1])
  const byteArrays = []

  // Process the byte characters in chunks
  for (let offset = 0; offset < byteCharacters.length; offset += 512) {
    const slice = byteCharacters.slice(offset, offset + 512)
    const byteNumbers = new Array(slice.length)
    for (let i = 0; i < slice.length; i++) {
      byteNumbers[i] = slice.charCodeAt(i)
    }
    const byteArray = new Uint8Array(byteNumbers)
    byteArrays.push(byteArray)
  }

  // Create and return a new Blob from the byte arrays
  return new Blob(byteArrays, { type: contentType })
}

export default {
  blobToBase64,
  base64ToBlob, // ++ ADDED: Export the new function
}
