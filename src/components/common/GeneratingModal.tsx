import Metric from '@/components/ui/Metric';
import Modal from '@/components/ui/Modal';
import ProgressBar from '@/components/ui/ProgressBar';
import { formatDuration } from '@/utils/formatDuration';

type GeneratingModalProps = {
  fileName: string; // Name of the video being made, e.g. "lecture_편집본.mp4"
  segmentCount: number;
  totalSeconds: number;
  progress: number; // 0 to 100
  onClose: () => void;
};

function GeneratingModal({
  fileName,
  segmentCount,
  totalSeconds,
  progress,
  onClose,
}: GeneratingModalProps) {
  return (
    <Modal title='영상 생성 중 ..' width='md' onClose={onClose} dismissible={false}>
      <div className='flex flex-col gap-4'>
        <div className='rounded-lg border border-line bg-raised p-4'>
          <p className='mb-3 text-2xl font-bold break-words'>{fileName}</p>
          <div className='grid gap-3 sm:grid-cols-[repeat(2,180px)]'>
            <Metric label='구간' value={`${segmentCount}개`} />
            <Metric label='길이' value={formatDuration(totalSeconds)} />
          </div>
        </div>
        <div className='flex flex-wrap items-start gap-3'>
          <p className='pt-1 text-section'>영상과 자막 저장 중</p>
          <div className='w-45 max-w-full'>
            <Metric label='진행률' value={`${progress}%`} />
          </div>
        </div>
        <ProgressBar value={progress} />
      </div>
    </Modal>
  );
}

export default GeneratingModal;
