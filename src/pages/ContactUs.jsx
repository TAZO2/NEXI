import React, { useState } from "react";
import { motion } from "framer-motion";
import { Mail, Phone, MapPin, Clock, Send, MessageSquare } from "lucide-react";
import "../styles/ContactUs.css";

const ContactUs = () => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: ""
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    // Form submission logic would go here
    console.log("Form submitted:", formData);
    alert("Thank you for your message! We'll get back to you soon.");
    setFormData({
      name: "",
      email: "",
      subject: "",
      message: ""
    });
  };

  return (
    <div className="contact-us-container">
      {/* Hero Section */}
      <section className="contact-hero">
        <motion.div 
          className="hero-content"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
        >
          <h1>Get in Touch</h1>
          <p>We'd love to hear from you. Let's start a conversation.</p>
        </motion.div>
      </section>

      {/* Contact Information Section */}
      <section className="contact-info-section">
        <div className="section-header">
          <h2>Contact Information</h2>
          <p>Choose the most convenient way to reach us</p>
        </div>
        
        <div className="contact-info-grid">
          <motion.div 
            className="contact-info-card"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="contact-icon">
              <Mail size={32} />
            </div>
            <h3>Email Us</h3>
            <p>We'll respond quickly</p>
            <a href="mailto:hello@company.com">hello@company.com</a>
          </motion.div>
          
          <motion.div 
            className="contact-info-card"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <div className="contact-icon">
              <Phone size={32} />
            </div>
            <h3>Call Us</h3>
            <p>Mon-Fri from 9am to 5pm</p>
            <a href="tel:+11234567890">+1 (123) 456-7890</a>
          </motion.div>
          
          <motion.div 
            className="contact-info-card"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <div className="contact-icon">
              <MapPin size={32} />
            </div>
            <h3>Visit Us</h3>
            <p>Come say hello at our office</p>
            <address>123 Innovation Blvd, Tech City, TC 12345</address>
          </motion.div>
          
          <motion.div 
            className="contact-info-card"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            <div className="contact-icon">
              <Clock size={32} />
            </div>
            <h3>Business Hours</h3>
            <p>We're available during these times</p>
            <div>Mon-Fri: 9:00 AM - 5:30 PM</div>
            <div>Sat: 10:00 AM - 2:00 PM</div>
          </motion.div>
        </div>
      </section>

      {/* Contact Form Section */}
      <section className="contact-form-section">
        <div className="form-container">
          <motion.div 
            className="form-content"
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7 }}
          >
            <h2>Send us a Message</h2>
            <p>Fill out the form below and we'll get back to you as soon as possible.</p>
            
            <form onSubmit={handleSubmit} className="contact-form">
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="name">Your Name</label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label htmlFor="email">Email Address</label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>
              
              <div className="form-group">
                <label htmlFor="subject">Subject</label>
                <input
                  type="text"
                  id="subject"
                  name="subject"
                  value={formData.subject}
                  onChange={handleChange}
                  required
                />
              </div>
              
              <div className="form-group">
                <label htmlFor="message">Your Message</label>
                <textarea
                  id="message"
                  name="message"
                  rows="5"
                  value={formData.message}
                  onChange={handleChange}
                  required
                ></textarea>
              </div>
              
              <motion.button 
                type="submit"
                className="submit-button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Send size={18} />
                Send Message
              </motion.button>
            </form>
          </motion.div>
          
          <motion.div 
            className="form-graphic"
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7 }}
          >
            <div className="graphic-element">
              <MessageSquare size={64} />
            </div>
          </motion.div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="faq-section">
        <div className="section-header">
          <h2>Frequently Asked Questions</h2>
          <p>Quick answers to common questions</p>
        </div>
        
        <div className="faq-grid">
          <motion.div 
            className="faq-card"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <h3>How quickly do you respond to inquiries?</h3>
            <p>We typically respond to all inquiries within 24 hours during business days. For urgent matters, please call us directly.</p>
          </motion.div>
          
          <motion.div 
            className="faq-card"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <h3>Do you offer custom solutions?</h3>
            <p>Yes, we specialize in custom solutions tailored to your specific needs. Contact us to discuss your requirements.</p>
          </motion.div>
          
          <motion.div 
            className="faq-card"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <h3>What are your business hours?</h3>
            <p>Our standard business hours are Monday to Friday, 9:00 AM to 5:30 PM. We're also available on Saturdays from 10:00 AM to 2:00 PM.</p>
          </motion.div>
          
          <motion.div 
            className="faq-card"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            <h3>Do you provide support after project completion?</h3>
            <p>Absolutely! We offer various support packages to ensure your solution continues to perform optimally after launch.</p>
          </motion.div>
        </div>
      </section>

      {/* Map Section */}
      <section className="map-section">
        <div className="section-header">
          <h2>Our Location</h2>
          <p>Come visit us at our headquarters</p>
        </div>
        
        <motion.div 
          className="map-container"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          transition={{ duration: 0.7 }}
        >
          <div className="map-placeholder">
            <MapPin size={48} />
            <p>Interactive Map Would Appear Here</p>
            <address>123 Innovation Blvd, Tech City, TC 12345</address>
          </div>
        </motion.div>
      </section>

      {/* CTA Section */}
      <section className="contact-cta-section">
        <motion.div 
          className="cta-content"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
        >
          <h2>Still have questions?</h2>
          <p>We're here to help you find the solutions you need.</p>
          <div className="cta-buttons">
            <motion.button 
              className="cta-button primary"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <Phone size={18} />
              Call Now
            </motion.button>
            <motion.button 
              className="cta-button secondary"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <Mail size={18} />
              Email Us
            </motion.button>
          </div>
        </motion.div>
      </section>
    </div>
  );
};

export default ContactUs;