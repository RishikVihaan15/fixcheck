import { Router } from 'express';
import mongoose from 'mongoose';
import Issue from '../models/Issue.js';

const router = Router();
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

// Escape characters that are meaningful in HTML attribute values and text nodes.
function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
}

router.get('/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.redirect(CLIENT_ORIGIN);
    }

    const issue = await Issue.findById(req.params.id).select('category description photoUrl location status').lean();

    if (!issue) {
      return res.redirect(CLIENT_ORIGIN);
    }

    const issueUrl = escHtml(`${CLIENT_ORIGIN}/issues/${req.params.id}`);
    const title = escHtml(`${issue.category.charAt(0).toUpperCase() + issue.category.slice(1)} Issue - FixCheck`);
    const description = escHtml(issue.description || `Civic issue reported: ${issue.category}`);
    const imageUrl = escHtml(issue.photoUrl);

    // Return HTML with Open Graph meta tags
    res.send(`
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  
  <!-- Open Graph / Facebook -->
  <meta property="og:type" content="website">
  <meta property="og:url" content="${issueUrl}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:image" content="${imageUrl}">
  
  <!-- Twitter -->
  <meta property="twitter:card" content="summary_large_image">
  <meta property="twitter:url" content="${issueUrl}">
  <meta property="twitter:title" content="${title}">
  <meta property="twitter:description" content="${description}">
  <meta property="twitter:image" content="${imageUrl}">
  
  <meta http-equiv="refresh" content="0; url=${issueUrl}">
  <title>${title}</title>
</head>
<body>
  <p>Redirecting to issue page... <a href="${issueUrl}">Click here if not redirected</a></p>
</body>
</html>
    `);
  } catch (err) {
    console.error('Share route error:', err);
    res.redirect(CLIENT_ORIGIN);
  }
});

export default router;
