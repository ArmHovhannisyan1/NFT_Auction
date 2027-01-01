type ExistingCollectionSelectorProps = {
  collections: readonly string[];
  onSelect: (address: string) => void;
  value: string;
  name: string;
  symbol: string;
};

export function ExistingCollectionSelector({
  collections, onSelect, value, name, symbol,
}: ExistingCollectionSelectorProps) {
  return (
    <div className="mt-6">
      <label className="block text-sm font-semibold">
        Collection
        <select
          className="mt-2 w-full rounded-sm border border-rule bg-paper px-3 py-3 font-mono text-sm font-normal"
          value={value}
          onChange={event => onSelect(event.target.value)}
        >
          <option value="">Choose a collection</option>
          {collections.map(address => (
            <option key={address} value={address}>
              {address.length > 16 ? `${address.slice(0, 10)}…${address.slice(-6)}` : address}
            </option>
          ))}
        </select>
      </label>
      {value && (
        <dl className="mt-5 grid grid-cols-2 gap-x-5 gap-y-4 border-t border-rule pt-5">
          {name && <div className="min-w-0">
            <dt className="text-xs text-muted">Name</dt>
            <dd className="mt-1 break-words font-semibold">{name}</dd>
          </div>}
          {symbol && <div className="min-w-0">
            <dt className="text-xs text-muted">Symbol</dt>
            <dd className="mt-1 break-words font-semibold">{symbol}</dd>
          </div>}
          <div className="col-span-2 min-w-0">
            <dt className="text-xs text-muted">Contract address</dt>
            <dd className="mt-1 break-all font-mono text-xs">{value}</dd>
          </div>
        </dl>
      )}
    </div>
  );
}
