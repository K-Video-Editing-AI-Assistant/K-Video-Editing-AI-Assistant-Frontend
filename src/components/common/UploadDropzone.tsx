import { useState } from 'react';
import type { ChangeEvent, DragEvent, RefObject } from 'react';
import clsx from 'clsx';
import VideoPreview from '@/components/common/VideoPreview';
import Button from '@/components/ui/Button';

type UploadDropzoneProps = {
  inputRef: RefObject<HTMLInputElement | null>;
  disabled: boolean;
  file: File | null;
  onFileSelect: (file: File) => void; // Called when the user picks a valid video
};

const ACCEPTED_TYPES = ['video/mp4', 'video/quicktime', 'video/webm'];

function UploadDropzone({ inputRef, file, disabled, onFileSelect }: UploadDropzoneProps) {
  // True while a file is being dragged over the box
  const [isDragging, setIsDragging] = useState(false);

  // Only pass video files on to the parent
  const handleFile = (file: File | undefined) => {
    if (!disabled && file && ACCEPTED_TYPES.includes(file.type)) {
      onFileSelect(file);
    }
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    handleFile(event.target.files?.[0]);
    // Reset so picking the same file twice still triggers a change
    event.target.value = '';
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    handleFile(event.dataTransfer.files[0]);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault(); // Required, otherwise the browser refuses drops
    if (!disabled) setIsDragging(true);
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      className={clsx(
        'mx-auto w-full overflow-hidden rounded-2xl border bg-surface',
        file
          ? 'max-w-200'
          : 'flex h-65 flex-col items-center justify-center gap-4 px-4 text-center',
        isDragging ? 'border-accent' : 'border-line',
      )}
    >
      {file ? (
        <VideoPreview file={file} className='block aspect-video w-full bg-black object-contain' />
      ) : (
        <>
          <span aria-hidden='true' className='text-title text-accent'>
            ↑
          </span>
          <p className='text-section font-bold'>여기에 영상을 끌어다 놓으세요</p>
          <p className='text-base text-muted'>MP4, MOV, WEBM · 영상 파일 1개</p>
          <Button
            variant='secondary'
            className='w-40 px-0'
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
          >
            파일 선택
          </Button>
        </>
      )}
      <input
        ref={inputRef}
        type='file'
        disabled={disabled}
        accept='video/mp4,video/quicktime,video/webm'
        className='hidden'
        onChange={handleChange}
      />
    </div>
  );
}

export default UploadDropzone;
