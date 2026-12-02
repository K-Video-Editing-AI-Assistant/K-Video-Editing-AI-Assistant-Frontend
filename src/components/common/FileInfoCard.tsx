import Button from '@/components/ui/Button';
import Metric from '@/components/ui/Metric';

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
    <div className='flex min-h-34.5 flex-wrap items-center gap-x-8 gap-y-4 rounded-2xl border border-line bg-surface p-6'>
      <p className='min-w-0 text-value font-bold break-words'>{name}</p>
      <div className='grid gap-2 sm:grid-cols-[repeat(2,180px)]'>
        <Metric label='길이' value={duration} />
        <Metric label='크기' value={size} />
      </div>
      <Button className='ml-auto w-45 px-0' disabled={disabled} onClick={onChangeFile}>
        파일 변경
      </Button>
    </div>
  );
}

export default FileInfoCard;
