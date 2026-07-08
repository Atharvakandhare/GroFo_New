import express from 'express';
var router = express.Router();

/* GET home page. */
router.get('/', (req, res) => {
  res.send({
    Data: "Highlight",
    message: "This is Sanket"
  })
});

export default router;
