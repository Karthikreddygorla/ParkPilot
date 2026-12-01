const db = require('../db');
const BaseModel = require('./BaseModel');

class Customer extends BaseModel {
  static table = 'customers';
  static pk = 'customer_id';
  static label = 'Customer';
  static duplicateMessage = 'A customer with that email address already exists.';

  static async list() {
    const [rows] = await db.query(
      `SELECT c.customer_id, c.full_name, c.email, c.phone, COUNT(v.vehicle_id) AS vehicle_count
         FROM customers c LEFT JOIN vehicles v ON v.customer_id = c.customer_id
        GROUP BY c.customer_id ORDER BY c.full_name`);
    return rows;
  }

  static async vehiclesOf(id) {
    const [rows] = await db.query('SELECT * FROM vehicles WHERE customer_id = ? ORDER BY registration_number', [id]);
    return rows;
  }

  // Search customers and their vehicles by name or registration
  static async search(q) {
    const like = `%${q}%`;
    const [rows] = await db.query(
      `SELECT c.customer_id, c.full_name, c.email, v.registration_number, v.make, v.model
         FROM customers c LEFT JOIN vehicles v ON v.customer_id = c.customer_id
        WHERE c.full_name LIKE ? OR v.registration_number LIKE ?
        ORDER BY c.full_name`, [like, like]);
    return rows;
  }

  static validate(body) {
    const errors = [];
    const clean = {
      full_name: this.text(body.full_name),
      email: this.text(body.email).toLowerCase(),
      phone: this.text(body.phone) || null
    };
    if (clean.full_name.length < 2) errors.push('Enter the customer\'s full name.');
    if (clean.full_name.length > 120) errors.push('The name is too long (120 characters at most).');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean.email)) errors.push('Enter a valid email address.');
    if (clean.phone && !/^[0-9 +()-]{6,30}$/.test(clean.phone)) errors.push('The phone number may only contain digits, spaces, + ( ) and -.');
    return { errors, clean };
  }
}

module.exports = Customer;
