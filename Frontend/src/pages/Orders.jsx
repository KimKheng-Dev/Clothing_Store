import OrdersTable from "../components/OrdersTable";

export default function Orders() {
  return (
    <div className="max-w-5xl mx-auto px-6 py-10">
      <h1 className="text-3xl font-bold mb-6">Your Orders</h1>
      <OrdersTable endpoint="/orders" detailsPath="/order-confirmation" />
    </div>
  );
}
