/** Maps the Harbor and Co. order onto AIM name-value fields. Card fields are added by the caller. */

export function aimOrderFields(order, invoice) {
  const customer = order.customer;
  const fields = [
    ["x_type", "AUTH_CAPTURE"],
    ["x_method", "CC"],
    ["x_amount", order.amount],
    ["x_currency_code", order.currency],
    ["x_tax", order.tax],
    ["x_freight", order.freight],
    ["x_invoice_num", invoice],
    ["x_description", `${order.merchant} order ${invoice}`],
    ["x_cust_id", invoice],
    ["x_email", customer.email],
    ["x_company", customer.company],
    ["x_first_name", customer.firstName],
    ["x_last_name", customer.lastName],
    ["x_address", customer.address],
    ["x_city", customer.city],
    ["x_state", customer.state],
    ["x_zip", customer.zip],
    ["x_country", customer.country],
    ["x_ship_to_company", customer.company],
    ["x_ship_to_first_name", customer.firstName],
    ["x_ship_to_last_name", customer.lastName],
    ["x_ship_to_address", customer.address],
    ["x_ship_to_city", customer.city],
    ["x_ship_to_state", customer.state],
    ["x_ship_to_zip", customer.zip],
    ["x_ship_to_country", customer.country],
  ];
  for (const item of order.items) {
    const taxable = item.taxable ? "Y" : "N";
    fields.push(["x_line_item", `${item.id}<|>${item.name}<|><|>${item.quantity}<|>${item.unitAmount}<|>${taxable}`]);
  }
  return fields;
}

export function aimFollowOnFields({ type, transId, amount, cardLast4 }) {
  const fields = [
    ["x_type", type],
    ["x_trans_id", transId],
  ];
  if (type === "PRIOR_AUTH_CAPTURE" || type === "CREDIT") {
    fields.push(["x_amount", amount]);
  }
  if (type === "CREDIT") {
    fields.push(["x_card_num", cardLast4]);
  }
  return fields;
}
