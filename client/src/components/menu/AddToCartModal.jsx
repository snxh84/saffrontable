import { useEffect, useMemo, useState } from 'react';
import { Check, Info } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { QuantityStepper } from '../ui/controls';
import { VegBadge, StarRating } from '../ui/StarRating';
import { LazyImage } from '../ui/LazyImage';
import { inr, cn } from '../../utils/format';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { unitPrice } from '../../utils/pricing';

/**
 * Customisation modal: spice/portion options, add-ons, qty, instructions —
 * with a live server-formula price preview.
 */
export function AddToCartModal({ open, onClose, food, onAdded }) {
  const { addItem } = useCart();
  const { isAuthenticated } = useAuth();
  const toast = useToast();

  const [selections, setSelections] = useState({}); // {groupName: [labels]}
  const [addOns, setAddOns] = useState([]); // [names]
  const [qty, setQty] = useState(1);
  const [instructions, setInstructions] = useState('');
  const [busy, setBusy] = useState(false);

  /* Reset + preselect required groups when opened */
  useEffect(() => {
    if (!open || !food) return;
    setQty(1);
    setInstructions('');
    setAddOns([]);
    const init = {};
    (food.customizations || []).forEach((g) => {
      init[g.name] = g.required && !g.multi && g.options?.length ? [g.options[0].label] : [];
    });
    setSelections(init);
  }, [open, food]);

  const price = useMemo(() => {
    if (!food) return 0;
    const custom = [];
    (food.customizations || []).forEach((g) => {
      (selections[g.name] || []).forEach((label) => {
        const opt = g.options?.find((o) => o.label === label);
        if (opt) custom.push({ group: g.name, label: opt.label, price: opt.price || 0 });
      });
    });
    const addons = (food.addOns || []).filter((a) => addOns.includes(a.name)).map((a) => ({ name: a.name, price: a.price || 0 }));
    return unitPrice({ price: food.discountedPrice || food.price, customizations: custom, addOns: addons }) * qty;
  }, [food, selections, addOns, qty]);

  if (!food) return null;

  const missingRequired = (food.customizations || []).some(
    (g) => g.required && !g.multi && !(selections[g.name] || []).length
  );

  const toggleOption = (group, label) => {
    setSelections((prev) => {
      const current = prev[group.name] || [];
      if (group.multi) {
        return { ...prev, [group.name]: current.includes(label) ? current.filter((l) => l !== label) : [...current, label] };
      }
      return { ...prev, [group.name]: [label] };
    });
  };

  const toggleAddon = (name) =>
    setAddOns((prev) => (prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name]));

  const submit = async () => {
    if (missingRequired) return toast.warning('Please choose a required option.');
    setBusy(true);
    try {
      const customizations = [];
      (food.customizations || []).forEach((g) => {
        (selections[g.name] || []).forEach((label) => {
          const opt = g.options?.find((o) => o.label === label);
          customizations.push({ group: g.name, label, price: opt?.price || 0 });
        });
      });
      const selectedAddOns = (food.addOns || []).filter((a) => addOns.includes(a.name)).map((a) => ({ name: a.name, price: a.price || 0 }));

      await addItem(food, { qty, customizations, addOns: selectedAddOns, instructions });
      toast.success(`${food.name} added to cart`);
      onAdded?.(food);
      onClose();
    } catch (err) {
      toast.error(err.message || 'Could not add item.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} size="md" title={food.name} subtitle={`Customise your dish — ${inr(food.discountedPrice || food.price)} each`} hideClose={false}>
      <div className="-mx-6 -mt-5 mb-5">
        <LazyImage src={food.image} alt={food.name} fallbackLabel={food.name} className="h-40 w-full" />
      </div>

      <div className="mb-4 flex items-center gap-3">
        <VegBadge isVeg={food.isVeg} />
        <StarRating value={food.rating} count={food.numReviews} size={13} />
        {food.isSpicy && (
          <span className="badge bg-chili/10 text-chili">Spicy</span>
        )}
        {food.isBestseller && <span className="badge bg-saffron/15 text-saffron-700">Bestseller</span>}
      </div>

      <p className="mb-5 text-sm leading-relaxed text-muted">{food.description}</p>

      {/* Customisation groups */}
      {(food.customizations || []).map((g) => (
        <fieldset key={g.name} className="mb-5">
          <legend className="mb-2.5 flex w-full items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-[0.14em] text-fg">{g.name}</span>
            <span className={cn('badge', g.required ? 'bg-wine/10 text-wine' : 'bg-fg/8 text-muted')}>
              {g.required ? 'Required' : 'Optional'}
            </span>
          </legend>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {(g.options || []).map((o) => {
              const selected = (selections[g.name] || []).includes(o.label);
              return (
                <button
                  type="button"
                  key={o.label}
                  onClick={() => toggleOption(g, o.label)}
                  className={cn(
                    'flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-sm transition',
                    selected ? 'border-saffron bg-saffron/10 font-semibold text-fg' : 'border-line bg-card text-muted hover:border-saffron/50'
                  )}
                >
                  <span className="flex items-center gap-2">
                    <span
                      className={cn(
                        'flex h-4 w-4 items-center justify-center border',
                        g.multi ? 'rounded-[4px]' : 'rounded-full',
                        selected ? 'border-saffron bg-saffron text-ink' : 'border-line'
                      )}
                    >
                      {selected && <Check size={11} strokeWidth={3.5} />}
                    </span>
                    {o.label}
                  </span>
                  {o.price > 0 && <span className="text-xs font-semibold text-saffron-600">+{inr(o.price)}</span>}
                </button>
              );
            })}
          </div>
        </fieldset>
      ))}

      {/* Add-ons */}
      {(food.addOns || []).length > 0 && (
        <fieldset className="mb-5">
          <legend className="mb-2.5 text-xs font-bold uppercase tracking-[0.14em] text-fg">Add-ons</legend>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {(food.addOns || []).map((a) => {
              const selected = addOns.includes(a.name);
              return (
                <button
                  type="button"
                  key={a.name}
                  onClick={() => toggleAddon(a.name)}
                  className={cn(
                    'flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-sm transition',
                    selected ? 'border-saffron bg-saffron/10 font-semibold text-fg' : 'border-line bg-card text-muted hover:border-saffron/50'
                  )}
                >
                  <span className="flex items-center gap-2">
                    <span
                      className={cn(
                        'flex h-4 w-4 items-center justify-center rounded-[4px] border',
                        selected ? 'border-saffron bg-saffron text-ink' : 'border-line'
                      )}
                    >
                      {selected && <Check size={11} strokeWidth={3.5} />}
                    </span>
                    {a.name}
                  </span>
                  <span className="text-xs font-semibold text-saffron-600">+{inr(a.price)}</span>
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      {/* Instructions */}
      <div className="mb-5">
        <label htmlFor="cart-instructions" className="field-label">Special instructions</label>
        <textarea
          id="cart-instructions"
          rows={2}
          maxLength={300}
          value={instructions}
          onChange={(e) => setInstructions(e.target.value)}
          placeholder="e.g. less oil, no coriander, pack sauce separately…"
          className="field resize-none"
        />
      </div>

      {/* Qty + total */}
      <div className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-card2 p-4">
        <QuantityStepper value={qty} onChange={setQty} />
        <div className="text-right">
          <p className="flex items-center justify-end gap-1.5 text-[11px] uppercase tracking-wider text-muted">
            <Info size={11} /> Total
          </p>
          <p className="font-display text-2xl font-bold text-fg">{inr(price)}</p>
        </div>
      </div>

      <button onClick={submit} disabled={busy || missingRequired} className="btn-gold btn-lg mt-4 w-full">
        {busy ? 'Adding…' : `Add ${qty} to cart · ${inr(price)}`}
      </button>
    </Modal>
  );
}

export default AddToCartModal;
