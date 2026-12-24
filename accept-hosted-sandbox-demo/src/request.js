/**
 * Maps the Harbor and Co. order onto an Authorize.Net JSON transactionRequest.
 * Key order follows the Authorize.Net schema, which the JSON API enforces.
 */

export function orderTransactionRequest(order, invoice, payment, transactionType = "authCaptureTransaction") {
  const customer = order.customer;
  const request = {
    transactionType,
    amount: order.amount,
  };
  if (payment) {
    request.payment = payment;
  }
  Object.assign(request, {
    order: {
      invoiceNumber: invoice,
      description: `${order.merchant} order ${invoice}`,
    },
    lineItems: {
      lineItem: order.items.map((item) => ({
        itemId: item.id,
        name: item.name,
        quantity: String(item.quantity),
        unitPrice: item.unitAmount,
        taxable: item.taxable,
      })),
    },
    tax: { amount: order.tax, name: "Sales tax", description: "8% sales tax" },
    shipping: { amount: order.freight, name: "Freight", description: "Wholesale freight" },
    customer: { type: "business", email: customer.email },
    billTo: address(customer),
    shipTo: address(customer),
  });
  return request;
}

function address(customer) {
  return {
    firstName: customer.firstName,
    lastName: customer.lastName,
    company: customer.company,
    address: customer.address,
    city: customer.city,
    state: customer.state,
    zip: customer.zip,
    country: customer.country,
  };
}

export function followOnTransactionRequest({ transactionType, amount, refTransId, cardLast4, expirationDate }) {
  const request = { transactionType };
  if (transactionType === "priorAuthCaptureTransaction" || transactionType === "refundTransaction") {
    request.amount = amount;
  }
  if (transactionType === "refundTransaction") {
    request.payment = { creditCard: { cardNumber: cardLast4, expirationDate } };
  }
  request.refTransId = refTransId;
  return request;
}
