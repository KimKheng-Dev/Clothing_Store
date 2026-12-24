import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../lib/api";
import ErrorMessage from "./ErrorMessage";

/** Loads and shows orders one page at a time. `detailsPath` is the start of each order's link. */
export default function OrdersTable({ endpoint, detailsPath, showCustomer = false }) {
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isCurrent = true; // ignore a slow reply after the page has changed
    apiRequest(`${endpoint}?page=${page}`)
      .then((data) => isCurrent && setResult(data))
      .catch((err) => isCurrent && setError(err));
    return () => {
      isCurrent = false;
    };
  }, [endpoint, page]);

  if (error) return <ErrorMessage error={error} />;
  if (!result) return <p className="text-gray-500">Loading orders...</p>;
  if (result.orders.length === 0) return <p className="text-gray-500">No orders yet.</p>;

  return (
    <>
      <div className="overflow-x-auto">
        <table className="min-w-full border text-sm bg-white">
          <thead>
            <tr className="bg-gray-100 text-left">
              <th className="p-2 border" scope="col">Order</th>
              <th className="p-2 border" scope="col">Date</th>
              {showCustomer && <th className="p-2 border" scope="col">Customer</th>}
              <th className="p-2 border" scope="col">Items</th>
              <th className="p-2 border" scope="col">Total</th>
              <th className="p-2 border" scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {result.orders.map((order) => (
              <tr key={order.order_id}>
                <td className="p-2 border">
                  <Link to={`${detailsPath}/${order.order_id}`} className="text-blue-600 hover:underline">
                    #{order.order_id}
                  </Link>
                </td>
                <td className="p-2 border">{new Date(order.order_date).toLocaleDateString()}</td>
                {showCustomer && <td className="p-2 border">{order.customer?.full_name ?? "Deleted customer"}</td>}
                <td className="p-2 border">
                  {order.items.map((item) => `${item.product_name} × ${item.quantity}`).join(", ")}
                </td>
                <td className="p-2 border">${order.total_amount.toFixed(2)}</td>
                <td className="p-2 border">{order.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {result.totalPages > 1 && (
        <div className="flex items-center justify-center gap-4 mt-4 text-sm">
          <button
            onClick={() => setPage(page - 1)}
            disabled={page <= 1}
            className="px-3 py-1 border rounded disabled:opacity-40"
          >
            Previous
          </button>
          <span>
            Page {result.page} of {result.totalPages}
          </span>
          <button
            onClick={() => setPage(page + 1)}
            disabled={page >= result.totalPages}
            className="px-3 py-1 border rounded disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </>
  );
}
