import Scheme from '../models/Scheme.js';
import asyncHandler from 'express-async-handler';

// @desc    Get all active government schemes
// @route   GET /api/schemes
// @access  Public
export const getSchemes = asyncHandler(async (req, res, next) => {
  const count = await Scheme.countDocuments();
  if (count === 0) {
    await Scheme.insertMany([
      {
        title: 'Pradhan Mantri Kisan Samman Nidhi (PM-KISAN)',
        description: 'Direct income support of ₹6,000 per year in three equal installments to all landholding farmer families across India.',
        category: 'Central Government',
        eligibility: 'All small and marginal farmer families with cultivable landholding in their names.',
        benefits: '₹6,000 per annum paid directly into Aadhaar-seeded bank accounts in 3 installments.',
        applicationLink: 'https://pmkisan.gov.in',
        isActive: true
      },
      {
        title: 'Pradhan Mantri Fasal Bima Yojana (PMFBY)',
        description: 'Comprehensive risk insurance against crop loss due to non-preventable natural risks from pre-sowing to post-harvest.',
        category: 'Subsidy',
        eligibility: 'All farmers growing notified crops in notified areas, including sharecroppers and tenant farmers.',
        benefits: 'Maximum premium of 1.5% for Rabi, 2% for Kharif, and 5% for commercial/horticultural crops; rest subsidized by Govt.',
        applicationLink: 'https://pmfby.gov.in',
        isActive: true
      },
      {
        title: 'Kisan Credit Card (KCC) Scheme',
        description: 'Concessional institutional credit to farmers for crop cultivation, post-harvest expenses, and farm asset maintenance.',
        category: 'Loan',
        eligibility: 'All farmers, individual/joint borrowers, tenant farmers, oral lessees & SHGs of farmers.',
        benefits: 'Short-term credit limit up to ₹3 Lakh at an effective interest rate of 4% per annum upon prompt repayment.',
        applicationLink: 'https://www.myscheme.gov.in/schemes/kcc',
        isActive: true
      },
      {
        title: 'Paramparagat Krishi Vikas Yojana (PKVY)',
        description: 'Promotion of commercial organic farming through certified cluster approach and Participatory Guarantee System (PGS).',
        category: 'Central Government',
        eligibility: 'Farmers willing to adopt organic farming practices forming a cluster of 50 or more acres.',
        benefits: 'Financial assistance of ₹50,000 per hectare for cluster formation, organic inputs, certification, and value addition.',
        applicationLink: 'https://pgsindia-ncof.gov.in',
        isActive: true
      },
      {
        title: 'Sub-Mission on Agricultural Mechanization (SMAM)',
        description: 'Financial subsidy for purchasing modern farm equipment, tractors, combine harvesters, and laser land levelers.',
        category: 'Subsidy',
        eligibility: 'Individual farmers, women farmers, SC/ST, and cooperative societies.',
        benefits: '40% to 50% capital subsidy on approved farm machinery and customized custom hiring centers.',
        applicationLink: 'https://agrimachinery.nic.in',
        isActive: true
      },
      {
        title: 'Dr. Punjabrao Deshmukh Interest Concession Scheme',
        description: '0% interest crop loan incentive for farmers in Maharashtra who repay short-term agricultural loans on or before the due date.',
        category: 'State Government',
        eligibility: 'Farmers taking crop loans up to ₹3 Lakh from cooperative or nationalized banks in Maharashtra.',
        benefits: '100% interest waiver (effective 0% interest rate) on loans up to ₹3,00,000 upon timely repayment.',
        applicationLink: 'https://mahadbt.maharashtra.gov.in',
        isActive: true
      }
    ]);
  }

  const query = { isActive: true };
  
  if (req.query.category) {
    query.category = req.query.category;
  }

  const schemes = await Scheme.find(query).sort('-createdAt');
  res.status(200).json(schemes);
});

// @desc    Get scheme by ID
// @route   GET /api/schemes/:id
// @access  Public
export const getSchemeById = asyncHandler(async (req, res, next) => {
  const scheme = await Scheme.findById(req.params.id);
  if (!scheme) {
    res.status(404);
    throw new Error('Scheme not found');
  }
  res.status(200).json(scheme);
});
