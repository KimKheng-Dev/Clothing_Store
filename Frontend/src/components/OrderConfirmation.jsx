import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { apiRequest } from "../lib/api";
import ErrorMessage from "./ErrorMessage";
import OrderDetails from "./OrderDetails";

/** Shown right after checkout, and when a customer opens a past order. */
export default function OrderConfirmation() {
  const { orderId } = useParams();
  const isNewOrder = useLocation().state?.isNewOrder;
  const [order, setOrder] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    apiRequest(`/orders/${orderId}`).then(setOrder).catch(setError);
  }, [orderId]);

  return (
    <div className="max-w-2xl mx-auto px-6 py-10">
      <h2 className="text-3xl font-bold mb-2">{isNewOrder ? "Thank you for your order!" : "Order details"}</h2>
      <p className="text-gray-600 mb-6">Order #{orderId}</p>

      {error && <ErrorMessage error={error} />}
      {!error && !order && <p className="text-gray-500">Loading order details...</p>}
      {order && <OrderDetails order={order} />}

      <div className="mt-6 flex gap-6">
        <Link to="/orders" className="text-blue-600 hover:underline">
          Your orders
        </Link>
        <Link to="/AllProducts" className="text-blue-600 hover:underline">
          Continue shopping
        </Link>
      </div>
    </div>
  );
}
