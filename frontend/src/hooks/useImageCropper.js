import { useState } from 'react';

export function useImageCropper() {
  const [cropperState, setCropperState] = useState({
    isOpen: false,
    imageSrc: null,
    fileName: '',
    mimeType: 'image/png',
    mode: 'avatar',
    onSaveCallback: null,
  });

  const openCropper = (file, mode = 'avatar', onSaveCallback) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCropperState({
        isOpen: true,
        imageSrc: reader.result,
        fileName: file.name,
        mimeType: file.type || 'image/png',
        mode,
        onSaveCallback,
      });
    };
    reader.readAsDataURL(file);
  };

  const closeCropper = () => {
    setCropperState((prev) => ({ ...prev, isOpen: false, imageSrc: null }));
  };

  return { cropperState, openCropper, closeCropper };
}
