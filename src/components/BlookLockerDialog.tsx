import { BLOOKS, getBlookById } from '../assets/blooks';
import { soundEngine } from '../audio/soundEngine';
import { ModalDialog } from './ModalDialog';

interface BlookLockerDialogProps {
  open: boolean;
  equippedBlookId: string;
  onSelect: (blookId: string) => void;
  onClose: () => void;
}

export function BlookLockerDialog({
  open,
  equippedBlookId,
  onSelect,
  onClose,
}: BlookLockerDialogProps) {
  const current = getBlookById(equippedBlookId);

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Blook Locker"
      wide
      footer={
        <button type="button" className="blk-btn blk-btn--green" onClick={onClose}>
          Done
        </button>
      }
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '16px',
          padding: '14px',
          borderRadius: '12px',
          background: 'var(--blk-surface-muted)',
          border: '2px solid var(--blk-border)',
        }}
      >
        <img
          src={current.imagePath}
          alt={current.name}
          width={68}
          height={68}
          style={{ objectFit: 'contain' }}
        />
        <div>
          <div style={{ fontWeight: 900, fontSize: 'calc(1.2rem * var(--blk-scale))' }}>
            {current.name}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
            <span
              className="blk-tier-pill"
              style={{ background: current.rarityColor }}
            >
              {current.rarity}
            </span>
            <span style={{ color: 'var(--blk-text-muted)', fontWeight: 700, fontSize: '0.9rem' }}>
              {current.pack}
            </span>
          </div>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(112px, 1fr))',
          gap: '10px',
        }}
      >
        {BLOOKS.map((blook) => {
          const isEquipped = blook.id === equippedBlookId;
          return (
            <button
              key={blook.id}
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onSelect(blook.id);
              }}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '6px',
                padding: '10px 8px',
                borderRadius: '12px',
                border: isEquipped ? '3px solid var(--blk-cyan)' : '2px solid var(--blk-border)',
                background: isEquipped ? 'rgba(11, 194, 207, 0.12)' : 'var(--blk-surface)',
                color: 'var(--blk-text)',
                cursor: 'pointer',
                fontWeight: 800,
                fontSize: '0.85rem',
              }}
            >
              <img
                src={blook.imagePath}
                alt={blook.name}
                width={52}
                height={52}
                style={{ objectFit: 'contain' }}
              />
              <span style={{ textAlign: 'center', lineHeight: 1.15 }}>{blook.name}</span>
              <span
                style={{
                  width: '10px',
                  height: '10px',
                  borderRadius: '999px',
                  background: blook.rarityColor,
                }}
                title={blook.rarity}
              />
            </button>
          );
        })}
      </div>
    </ModalDialog>
  );
}
