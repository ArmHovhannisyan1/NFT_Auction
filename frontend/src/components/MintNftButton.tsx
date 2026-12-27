type MintNftButtonProps = {
  onMint: () => void;
  disabled?: boolean;
};

export function MintNftButton({ onMint, disabled }: MintNftButtonProps) {
  return (
    <div className="mt-4">
      <button
        onClick={onMint}
        className="action"
        disabled={disabled}
      >
        Mint NFT
      </button>
    </div>
  );
}
