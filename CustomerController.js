const CrudController = require('./CrudController');
const Customer = require('../models/Customer');

class CustomerController extends CrudController {
  constructor() { super({ model: Customer, view: 'customers', base: '/customers', singular: 'customer', plural: 'customers' }); }
  async showData(customer) { return { customer, vehicles: await Customer.vehiclesOf(customer.customer_id) }; }
  heading(c) { return c.full_name; }
}

module.exports = CustomerController;
