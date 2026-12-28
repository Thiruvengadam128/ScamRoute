export function notImplemented(feature) {
  return (req, res) => {
    res.status(501).json({
      error: {
        code: 'NOT_IMPLEMENTED',
        message: `${feature} is not implemented yet.`,
        requestId: req.id,
      },
    })
  }
}
