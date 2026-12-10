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
    <Modal title='영상 생성 중…' width='compact' onClose={onClose} dismissible={false}>
      <div className='flex flex-col gap-4'>
        <div className='rounded-xl border border-divider bg-bg p-4'>
          <p className='mb-3 font-bold wrap-anywhere'>{fileName}</p>
          <div className='flex flex-wrap gap-2'>
            <Metric compact label='구간' value={`${segmentCount}개`} />
            <Metric compact label='길이' value={formatDuration(totalSeconds)} />
          </div>
        </div>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <p className='text-sm text-muted'>영상과 자막 저장 중</p>
          <p className='text-lg font-bold text-accent tabular-nums'>{progress}%</p>
        </div>
        <ProgressBar value={progress} />
      </div>
    </Modal>
  );
}

export default GeneratingModal;
