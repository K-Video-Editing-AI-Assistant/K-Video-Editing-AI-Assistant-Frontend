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

const MAX_UPLOAD_BYTES = 250 * 1024 * 1024;

function UploadDropzone({ inputRef, file, disabled, onFileSelect }: UploadDropzoneProps) {
  // True while a file is being dragged over the box
  const [isDragging, setIsDragging] = useState(false);
  const [fileError, setFileError] = useState('');

  // Only pass video files on to the parent
  const handleFile = (file: File | undefined) => {
    if (disabled || !file) return;
    if (!file.name.toLowerCase().endsWith('.mp4')) {
      setFileError('MP4 파일을 선택해 주세요.');
      return;
    }
    if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) {
      setFileError('내용이 있는 250 MiB 이하의 영상을 선택해 주세요.');
      return;
    }
    setFileError('');
    onFileSelect(file);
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
        'relative w-full overflow-hidden rounded-[20px] border bg-surface',
        file
          ? ''
          : 'flex min-h-100 flex-col items-center justify-center gap-5 border-dashed px-4 py-8 text-center',
        isDragging ? 'border-accent bg-accent/5' : fileError ? 'border-error/60' : 'border-divider',
      )}
    >
      {file ? (
        <div className='relative'>
          <VideoPreview
            file={file}
            className='block aspect-video max-h-120 w-full bg-black object-contain'
          />
          {disabled && (
            <div role='status' className='absolute inset-0 grid place-items-center bg-black/50'>
              <span className='rounded-full border border-accent/50 bg-bg/80 px-4 py-2 text-sm font-bold text-accent'>
                업로드 중…
              </span>
            </div>
          )}
        </div>
      ) : (
        <>
          <span
            aria-hidden='true'
            className={clsx(
              'grid size-22 place-items-center rounded-3xl text-3xl',
              fileError ? 'bg-error/10 text-error' : 'bg-accent/10 text-accent',
            )}
          >
            {fileError ? '!' : '↑'}
          </span>
          <p className='text-section font-bold'>
            {isDragging ? '여기에 놓으면 파일이 선택돼요' : '여기에 영상을 끌어다 놓으세요'}
          </p>
          <p className='text-sm text-muted'>
            <span className='mr-2 rounded-md border border-divider bg-raised px-2 py-1 text-xs font-bold text-fg'>
              MP4
            </span>
            영상 파일 1개 · 최대 250 MiB
          </p>
          <Button disabled={disabled} onClick={() => inputRef.current?.click()}>
            {fileError ? '다른 파일 선택' : '파일 선택'}
          </Button>
        </>
      )}
      {fileError && (
        <p role='alert' className='rounded-lg bg-error/10 px-3 py-2 text-center text-sm text-error'>
          {fileError}
        </p>
      )}
      <input
        ref={inputRef}
        type='file'
        disabled={disabled}
        accept='.mp4,video/mp4'
        className='hidden'
        onChange={handleChange}
      />
    </div>
  );
}

export default UploadDropzone;
