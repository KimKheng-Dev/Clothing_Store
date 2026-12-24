import { useState } from 'react';
import { useCart } from '../context/CartContext';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../lib/api';
import ErrorMessage from './ErrorMessage';

export default function Checkout() {
  const { cartItems, clearCart, setCartItems } = useCart();
  const navigate = useNavigate();
  const [paymentMethod, setPaymentMethod] = useState('credit_card');
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const total = cartItems.reduce((sum, item) => sum + item.variant.price * item.quantity, 0);

  // Replaces the saved prices and stock with current ones, and drops items no longer sold.
  const refreshCart = async () => {
    const products = await apiRequest('/products');
    const current = new Map(
      products.flatMap((product) => product.variants.map((variant) => [variant.variant_id, { product, variant }]))
    );
    setCartItems((items) =>
      items
        .filter((item) => current.has(item.variant.variant_id))
        .map((item) => ({ ...item, ...current.get(item.variant.variant_id) }))
    );
  };

  const handleCheckout = async () => {
    setError(null);
    setIsSubmitting(true);
    try {
      const { orderId } = await apiRequest('/checkout', {
        method: 'POST',
        body: {
          items: cartItems.map(({ variant, quantity }) => ({
            variant: { variant_id: variant.variant_id },
            quantity,
          })),
          paymentMethod,
          expectedTotal: total,
        },
      });
      clearCart();
      navigate(`/order-confirmation/${orderId}`, { state: { isNewOrder: true } });
    } catch (err) {
      setError(err);
      if (err.status === 409) await refreshCart().catch(console.error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white px-6 py-10">
      <div className="max-w-5xl mx-auto">
        <h2 className="text-3xl font-bold mb-6">Checkout</h2>

        {error && <div className="mb-4"><ErrorMessage error={error} /></div>}

        {cartItems.length > 0 ? (
          <>
            <div className="space-y-6">
              {cartItems.map((item, index) => (
                <div key={index} className="flex items-center gap-4 border rounded p-4 shadow">
                  <img
                    src={item.product.image_url || '/placeholder.jpg'}
                    alt={item.product.product_name}
                    className="w-24 h-24 object-cover rounded"
                  />
                  <div className="flex-1">
                    <h4 className="text-lg font-semibold">{item.product.product_name}</h4>
                    <p className="text-gray-600 text-sm">
                      Size: {item.variant.size} | Color: {item.variant.color} | Quantity: {item.quantity}
                    </p>
                    <p className="text-black font-semibold">
                      ${(item.variant.price * item.quantity).toFixed(2)}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6">
              <label className="block mb-2">Payment Method</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full p-2 border rounded"
              >
                <option value="credit_card">Credit Card</option>
                <option value="paypal">PayPal</option>
                <option value="cash_on_delivery">Cash on Delivery</option>
              </select>
            </div>

            <div className="mt-8 text-right">
              <p className="text-xl font-semibold mb-4">Total: ${total.toFixed(2)}</p>
              <button
                onClick={handleCheckout}
                disabled={isSubmitting}
                className="bg-black text-white px-6 py-2 rounded hover:bg-gray-800 disabled:bg-gray-500"
              >
                {isSubmitting ? 'Placing order...' : 'Place Order'}
              </button>
            </div>
          </>
        ) : (
          <p className="text-center">
            Your cart is empty.{' '}
            <button onClick={() => navigate('/Cart')} className="text-blue-600 underline">
              Go to Cart
            </button>
          </p>
        )}
      </div>
    </div>
  );
}
