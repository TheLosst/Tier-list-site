'use client';

import { useState, useRef, useCallback } from 'react';
import type { Card } from '@/types';

interface ImageUploaderProps {
  onUpload: (cards: Card[]) => void;
}

let uploadCounter = 0;

function resizeImage(dataUrl: string, maxSize: number): Promise<string> {
  return new Promise((resolve) => {
    const img = document.createElement('img');
    img.onload = () => {
      let w = img.naturalWidth;
      let h = img.naturalHeight;
      if (w <= maxSize && h <= maxSize) {
        resolve(dataUrl);
        return;
      }
      if (w > h) {
        h = Math.round(h * (maxSize / w));
        w = maxSize;
      } else {
        w = Math.round(w * (maxSize / h));
        h = maxSize;
      }
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL('image/webp', 0.82));
    };
    img.src = dataUrl;
  });
}

export default function ImageUploader({ onUpload }: ImageUploaderProps) {
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFiles = useCallback(
    async (files: FileList | File[]) => {
      const imageFiles = Array.from(files).filter((f) =>
        f.type.startsWith('image/')
      );
      if (imageFiles.length === 0) return;

      const cards: Card[] = [];

      for (const file of imageFiles) {
        const dataUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = (e) => resolve(e.target?.result as string);
          reader.readAsDataURL(file);
        });

        const resized = await resizeImage(dataUrl, 200);
        const name = file.name.replace(/\.[^/.]+$/, '');

        cards.push({
          id: `card_${Date.now()}_${++uploadCounter}`,
          imageUrl: resized,
          name,
        });
      }

      onUpload(cards);
    },
    [onUpload]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDraggingOver(false);
      if (e.dataTransfer.files.length > 0) {
        processFiles(e.dataTransfer.files);
      }
    },
    [processFiles]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setIsDraggingOver(false);
  }, []);

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files.length > 0) {
        processFiles(e.target.files);
        e.target.value = '';
      }
    },
    [processFiles]
  );

  return (
    <div className="image-uploader glass-panel">
      <div
        className={`upload-zone ${isDraggingOver ? 'upload-zone-active' : ''}`}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => fileInputRef.current?.click()}
      >
        <div className="upload-icon">📁</div>
        <p className="upload-text">
          Перетащите изображения сюда или{' '}
          <span className="upload-link">нажмите для выбора</span>
        </p>
        <p className="upload-hint">PNG, JPG, WEBP</p>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleFileInput}
          style={{ display: 'none' }}
        />
      </div>
    </div>
  );
}
