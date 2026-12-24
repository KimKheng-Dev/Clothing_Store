import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import { apiRequest } from "../../lib/api";
import ErrorMessage from "../../components/ErrorMessage";
import OrderDetails from "../../components/OrderDetails";

export default function AdminOrderDetail() {
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    apiRequest(`/admin/orders/${orderId}`).then(setOrder).catch(setError);
  }, [orderId]);

  const changeStatus = async (status) => {
    if (status === "Cancelled" && !window.confirm("Cancel this order and return its items to stock?")) return;

    setIsSaving(true);
    try {
      setOrder(await apiRequest(`/admin/orders/${orderId}/status`, { method: "PATCH", body: { status } }));
      toast.success(`Order is now: ${status}`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-6 py-10">
      <Link to="/admin/orders" className="text-blue-600 hover:underline text-sm">
        ← All orders
      </Link>
      <h1 className="text-3xl font-bold mt-2 mb-6">Order #{orderId}</h1>

      {error && <ErrorMessage error={error} />}
      {!error && !order && <p className="text-gray-500">Loading order details...</p>}
      {order && (
        <>
          <p className="mb-4">
            {order.customer ? `${order.customer.full_name} (${order.customer.email})` : "Deleted customer"}
          </p>
          <OrderDetails order={order} />
          <div className="mt-6 flex flex-wrap gap-4">
            {order.next_statuses.map((status) => (
              <button
                key={status}
                onClick={() => changeStatus(status)}
                disabled={isSaving}
                className={`text-white px-4 py-2 rounded disabled:opacity-50 ${
                  status === "Cancelled" ? "bg-red-600 hover:bg-red-700" : "bg-green-600 hover:bg-green-700"
                }`}
              >
                {status === "Cancelled" ? "Cancel order" : `Mark as ${status}`}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
