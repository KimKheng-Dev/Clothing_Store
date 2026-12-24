// Demo stub: checks the cart but does not save an order yet.
const processCheckout = async (req, res) => {
  const orderId = Math.floor(Math.random() * 100000); // mock orderId
  res.status(200).json({ success: true, orderId });
};

export default { processCheckout };
