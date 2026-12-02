export const initialProducts = [
  { id: 1, name: 'Iced Latte', category: 'Coffee', price: 3.5, stock: 28, status: 'Available', emoji: '🧋' },
  { id: 2, name: 'Cappuccino', category: 'Coffee', price: 3, stock: 18, status: 'Available', emoji: '☕' },
  { id: 3, name: 'Matcha Latte', category: 'Tea', price: 4, stock: 12, status: 'Available', emoji: '🍵' },
  { id: 4, name: 'Blueberry Muffin', category: 'Bakery', price: 2.75, stock: 0, status: 'Out of stock', emoji: '🧁' },
  { id: 5, name: 'Strawberry Soda', category: 'Drinks', price: 2.5, stock: 22, status: 'Available', emoji: '🥤' },
]

export const initialOrders = [
  { id: 'ORD-1052', customer: 'Sokha', items: 2, total: 7.5, status: 'Completed', date: 'Today, 09:15 AM' },
  { id: 'ORD-1051', customer: 'Dara', items: 1, total: 4, status: 'Preparing', date: 'Today, 09:08 AM' },
  { id: 'ORD-1050', customer: 'Sreyneang', items: 3, total: 9.25, status: 'Pending', date: 'Today, 08:52 AM' },
  { id: 'ORD-1049', customer: 'Vicheka', items: 2, total: 6.5, status: 'Completed', date: 'Today, 08:40 AM' },
  { id: 'ORD-1048', customer: 'Bora', items: 1, total: 3.5, status: 'Cancelled', date: 'Today, 08:22 AM' },
]

export const sugarLevels = [
  { value: '0%', label: 'No sugar (0%)' },
  { value: '25%', label: 'Less sweet (25%)' },
  { value: '50%', label: 'Half sugar (50%)' },
  { value: '75%', label: 'Reduced sugar (75%)' },
  { value: '100%', label: 'Regular sugar (100%)' },
];
