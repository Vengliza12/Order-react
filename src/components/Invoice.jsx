import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Coffee, Printer, X } from 'lucide-react';
import { money } from '../utils/format';

export default function Invoice({ order, generatedAt, onClose, store = { name: 'Main Store' } }) {
  const dialogRef = useRef(null);
  const invoiceNumber = `INV-${order.id.replace(/^ORD-/, '')}`;
  const generatedDate = new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Bangkok',
  }).format(generatedAt);

  useEffect(() => {
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.focus();
    function handleKey(event) {
      if (event.key === 'Escape') onClose();
      if (event.key !== 'Tab') return;
      const buttons = dialogRef.current?.querySelectorAll('button');
      if (!buttons?.length) return;
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === dialogRef.current)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || document.activeElement === dialogRef.current)) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKey);
      previousFocus?.focus();
    };
  }, [onClose]);

  if (order.status !== 'Completed') return null;

  return createPortal(
    <div className="invoice-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="invoice-dialog" ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="invoice-title">
        <div className="invoice-toolbar">
          <strong>Invoice preview</strong>
          <div className="row-actions">
            <button type="button" className="primary-button" onClick={() => window.print()}><Printer size={16} /> Print / Save PDF</button>
            <button type="button" className="icon-button" onClick={onClose} aria-label="Close invoice"><X size={19} /></button>
          </div>
        </div>
        <article className="invoice-paper">
          <div className="invoice-heading">
            <div><div className="invoice-brand"><Coffee size={25} /><strong>orderly.</strong></div><p>{store.name}</p>{store.address && <p>{store.address}</p>}{store.phone && <p>{store.phone}</p>}{store.email && <p>{store.email}</p>}</div>
            <div className="invoice-reference"><h1 id="invoice-title">INVOICE</h1><strong>{invoiceNumber}</strong><p>Completed order</p></div>
          </div>
          <div className="invoice-details">
            <div><h2>Bill to</h2><strong>{order.customer}</strong></div>
            <dl><div><dt>Order number</dt><dd>{order.id}</dd></div><div><dt>Sugar level</dt><dd>{order.sugarLevel || 'Not specified'}</dd></div><div><dt>Order date</dt><dd>{order.date}</dd></div><div><dt>Generated on</dt><dd>{generatedDate} (Bangkok)</dd></div></dl>
          </div>
          <div className="invoice-table-wrap">
            <table className="invoice-table">
              <thead><tr><th scope="col">DESCRIPTION</th><th scope="col">QUANTITY</th><th scope="col">AMOUNT (USD)</th></tr></thead>
              <tbody><tr><td>{order.productName || `Customer order ${order.id}`}</td><td>{order.items}</td><td>{money(order.total)}</td></tr></tbody>
            </table>
          </div>
          <div className="invoice-total"><span>Total (USD)</span><strong>{money(order.total)}</strong></div>
          <p className="invoice-thanks">Thank you for your business!</p>
        </article>
      </section>
    </div>, document.body,
  );
}
