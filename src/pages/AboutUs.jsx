import React from "react";
import { motion } from "framer-motion";
import { Users, Target, Award, Heart, Clock, Globe, Shield } from "lucide-react";
import "../styles/AboutUs.css";

const AboutUs = () => {
  return (
    <div className="about-us-container">
      {/* Hero Section */}
      <section className="about-hero">
        <motion.div 
          className="hero-content"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
        >
          <h1>About Our Company</h1>
          <p>We're a team of passionate individuals dedicated to creating exceptional digital experiences that make a difference.</p>
        </motion.div>
        <div className="hero-graphic">
          <div className="graphic-element"></div>
        </div>
      </section>

      {/* Values Section */}
      <section className="values-section">
        <div className="section-header">
          <h2>Our Values</h2>
          <p>These principles guide everything we do</p>
        </div>
        
        <div className="values-grid">
          <motion.div 
            className="value-card"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="value-icon">
              <Heart size={32} />
            </div>
            <h3>Passion</h3>
            <p>We love what we do and it shows in every project we deliver to our clients.</p>
          </motion.div>
          
          <motion.div 
            className="value-card"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <div className="value-icon">
              <Shield size={32} />
            </div>
            <h3>Integrity</h3>
            <p>We believe in transparency, honesty, and doing what's right even when no one is watching.</p>
          </motion.div>
          
          <motion.div 
            className="value-card"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <div className="value-icon">
              <Globe size={32} />
            </div>
            <h3>Innovation</h3>
            <p>We constantly push boundaries and explore new possibilities to deliver cutting-edge solutions.</p>
          </motion.div>
        </div>
      </section>

      {/* Team Section */}
      <section className="team-section">
        <div className="section-header">
          <h2>Our Team</h2>
          <p>Meet the talented people behind our success</p>
        </div>
        
        <div className="team-grid">
          <motion.div 
            className="team-card"
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
          >
            <div className="team-image">
              <div className="image-placeholder"></div>
            </div>
            <div className="team-info">
              <h3>Sarah Johnson</h3>
              <p>CEO & Founder</p>
            </div>
          </motion.div>
          
          <motion.div 
            className="team-card"
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <div className="team-image">
              <div className="image-placeholder"></div>
            </div>
            <div className="team-info">
              <h3>Michael Chen</h3>
              <p>Lead Developer</p>
            </div>
          </motion.div>
          
          <motion.div 
            className="team-card"
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <div className="team-image">
              <div className="image-placeholder"></div>
            </div>
            <div className="team-info">
              <h3>Emma Rodriguez</h3>
              <p>Creative Director</p>
            </div>
          </motion.div>
          
          <motion.div 
            className="team-card"
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            <div className="team-image">
              <div className="image-placeholder"></div>
            </div>
            <div className="team-info">
              <h3>David Kim</h3>
              <p>Product Manager</p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="stats-section">
        <div className="stats-container">
          <motion.div 
            className="stat-item"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <h3>250+</h3>
            <p>Projects Completed</p>
          </motion.div>
          
          <motion.div 
            className="stat-item"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <h3>98%</h3>
            <p>Client Satisfaction</p>
          </motion.div>
          
          <motion.div 
            className="stat-item"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <h3>15+</h3>
            <p>Years Experience</p>
          </motion.div>
          
          <motion.div 
            className="stat-item"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            <h3>50+</h3>
            <p>Team Members</p>
          </motion.div>
        </div>
      </section>

      {/* Mission Section */}
      <section className="mission-section">
        <div className="mission-content">
          <motion.div 
            className="mission-text"
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7 }}
          >
            <h2>Our Mission</h2>
            <p>To empower businesses with innovative digital solutions that drive growth, enhance user experiences, and create lasting value.</p>
            <p>We believe technology should be accessible, intuitive, and transformative. That's why we're committed to delivering excellence in every project we undertake.</p>
          </motion.div>
          
          <motion.div 
            className="mission-graphic"
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7 }}
          >
            <div className="graphic-circle">
              <Target size={48} />
            </div>
          </motion.div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="cta-section">
        <motion.div 
          className="cta-content"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
        >
          <h2>Ready to work with us?</h2>
          <p>Let's discuss how we can help you achieve your goals</p>
          <button className="cta-button">Get in Touch</button>
        </motion.div>
      </section>
    </div>
  );
};

export default AboutUs;