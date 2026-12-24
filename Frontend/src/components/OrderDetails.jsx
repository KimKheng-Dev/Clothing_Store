export default function OrderDetails({ order }) {
  return (
    <div className="bg-white border rounded-lg shadow p-6 text-left">
      <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
        <dt className="text-gray-500">Date</dt>
        <dd>{new Date(order.order_date).toLocaleString()}</dd>
        <dt className="text-gray-500">Status</dt>
        <dd>{order.status}</dd>
        <dt className="text-gray-500">Payment</dt>
        <dd>{order.payment_method ? `${order.payment_method} (${order.payment_status})` : "N/A"}</dd>
      </dl>

      <ul className="mt-6 divide-y border-t border-b">
        {order.items.map((item) => (
          <li key={item.order_item_id} className="flex justify-between gap-4 py-3">
            <span>
              {item.product_name}{" "}
              <span className="text-gray-500 text-sm">
                ({item.size}, {item.color}) × {item.quantity}
              </span>
            </span>
            <span>${(item.unit_price * item.quantity).toFixed(2)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-right text-lg font-semibold">Total: ${order.total_amount.toFixed(2)}</p>
    </div>
  );
}
