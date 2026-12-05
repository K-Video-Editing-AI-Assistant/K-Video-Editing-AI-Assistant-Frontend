import { useState } from 'react';
import type { ChangeEvent, DragEvent, RefObject } from 'react';
import clsx from 'clsx';
import VideoPreview from '@/components/common/VideoPreview';
import Button from '@/components/ui/Button';

type UploadDropzoneProps = {
  inputRef: RefObject<HTMLInputElement | null>;
  file: File | null;
  onFileSelect: (file: File) => void; // Called when the user picks a valid video
};

const MAX_UPLOAD_BYTES = 250 * 1024 * 1024;

function UploadDropzone({ inputRef, file, onFileSelect }: UploadDropzoneProps) {
  // True while a file is being dragged over the box
  const [isDragging, setIsDragging] = useState(false);
  const [fileError, setFileError] = useState('');

  // Only pass video files on to the parent
  const handleFile = (file: File | undefined) => {
    if (!file) return;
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
    setIsDragging(true);
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      className={clsx(
        'video-frame relative overflow-hidden rounded-[20px] border bg-surface',
        file
          ? ''
          : 'flex flex-col items-center justify-center gap-2 border-dashed p-3 text-center sm:gap-3',
        isDragging ? 'border-accent bg-accent/5' : fileError ? 'border-error/60' : 'border-divider',
      )}
    >
      {file ? (
        <VideoPreview file={file} className='block size-full bg-black object-contain' />
      ) : (
        <>
          <span
            aria-hidden='true'
            className={clsx(
              'grid size-10 shrink-0 place-items-center rounded-xl text-xl sm:size-12',
              fileError ? 'bg-error/10 text-error' : 'bg-accent/10 text-accent',
            )}
          >
            {fileError ? '!' : '↑'}
          </span>
          <p className='text-sm font-bold sm:text-base'>
            {isDragging ? '여기에 놓으면 파일이 선택돼요' : '여기에 영상을 끌어다 놓으세요'}
          </p>
          <p className='text-xs text-muted'>
            <span className='mr-2 rounded-md border border-divider bg-raised px-2 py-1 text-xs font-bold text-fg'>
              MP4
            </span>
            영상 파일 1개 · 최대 250 MiB
          </p>
          <Button onClick={() => inputRef.current?.click()}>
            {fileError ? '다른 파일 선택' : '파일 선택'}
          </Button>
        </>
      )}
      {fileError && (
        <p
          role='alert'
          className='absolute inset-x-0 bottom-0 bg-bg/95 px-3 py-1 text-center text-xs text-error'
        >
          {fileError}
        </p>
      )}
      <input
        ref={inputRef}
        type='file'
        accept='.mp4,video/mp4'
        className='hidden'
        onChange={handleChange}
      />
    </div>
  );
}

export default UploadDropzone;
