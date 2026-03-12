/**
 * Копирует текст в буфер обмена.
 * @param text Текст для копирования
 * @returns Promise<boolean> - удачно ли прошло копирование.
 */
export const copyToClipboard = async (text: string): Promise<boolean> => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        // Современный метод в безопасном (HTTPS) контексте
        await navigator.clipboard.writeText(text);
        return true;
      } else {
        // Альтернативный метод для более старых браузеров
        const textArea = document.createElement("textarea");
        textArea.value = text;
        textArea.style.position = "absolute";
        textArea.style.left = "-999999px";
        document.body.appendChild(textArea);
        textArea.select();
        const success = document.execCommand("copy");
        document.body.removeChild(textArea);
        return success;
      }
    } catch (error) {
      console.error("Ошибка копирования текста: ", error);
      return false;
    }
  };
  