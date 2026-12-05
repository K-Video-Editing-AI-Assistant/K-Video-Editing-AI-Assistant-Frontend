import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import VideoPreview from '@/components/common/VideoPreview';

type AnalysisFailedModalProps = {
  file: File; // The video that failed, shown blurred behind the warning icon
  error: string;
  onChangeFile: () => void; // "파일 바꾸기"
  onRetry: () => void; // "다시 분석"
  onClose: () => void; // The X button, Esc, or a click on the dark background
};

function AnalysisFailedModal({
  file,
  error,
  onChangeFile,
  onRetry,
  onClose,
}: AnalysisFailedModalProps) {
  return (
    <Modal
      title='영상을 분석하지 못했어요'
      width='compact'
      titleTone='error'
      onClose={onClose}
      footer={
        <>
          <Button variant='secondary' onClick={onChangeFile}>
            파일 바꾸기
          </Button>
          <Button onClick={onRetry}>다시 분석</Button>
        </>
      }
    >
      <div className='flex flex-col gap-4'>
        {/* overflow-hidden keeps the blurred edges inside the rounded box */}
        <div className='relative mx-auto aspect-4/3 w-full max-w-48 overflow-hidden rounded-lg'>
          <VideoPreview
            file={file}
            className='block size-full object-contain blur-sm brightness-50'
          />
          <div className='absolute inset-0 flex items-center justify-center'>
            <span
              aria-hidden='true'
              className='flex size-12 items-center justify-center rounded-full border border-error bg-bg/60 text-2xl font-bold text-error'
            >
              !
            </span>
          </div>
        </div>

        <p className='rounded-lg border border-divider bg-raised px-4 py-3 text-sm font-bold wrap-anywhere'>
          {file.name}
        </p>
        <div className='space-y-1 text-sm text-muted'>
          <p role='alert' className='text-error'>
            {error}
          </p>
          <p>선택한 영상은 유지됩니다.</p>
        </div>
      </div>
    </Modal>
  );
}

export default AnalysisFailedModal;
