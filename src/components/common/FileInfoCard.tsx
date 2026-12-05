import Button from '@/components/ui/Button';

type FileInfoCardProps = {
  name: string; // e.g. "숲_강의.mp4"
  duration: string; // e.g. "12:30"
  size: string; // e.g. "128 MB"
  disabled: boolean;
  onChangeFile: () => void; // Called when the user clicks "파일 변경"
};

// This component only displays what it is given. It does not read the file itself.
function FileInfoCard({ name, duration, size, disabled, onChangeFile }: FileInfoCardProps) {
  return (
    <div className='flex min-h-26 flex-wrap items-center gap-4 rounded-[20px] border border-divider bg-surface p-5'>
      <div className='min-w-0 space-y-2'>
        <p className='text-[17px] font-bold break-words'>{name}</p>
        <dl className='flex flex-wrap gap-2 text-sm'>
          <div className='flex gap-2 rounded-[10px] border border-divider bg-raised px-3 py-1.5'>
            <dt className='text-xs text-muted'>길이</dt>
            <dd className='font-bold'>{duration}</dd>
          </div>
          <div className='flex gap-2 rounded-[10px] border border-divider bg-raised px-3 py-1.5'>
            <dt className='text-xs text-muted'>크기</dt>
            <dd className='font-bold'>{size}</dd>
          </div>
        </dl>
      </div>
      <Button variant='accentText' className='ml-auto' disabled={disabled} onClick={onChangeFile}>
        파일 변경
      </Button>
    </div>
  );
}

export default FileInfoCard;
