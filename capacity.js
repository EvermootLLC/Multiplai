// Solo sandbox budgets. Keep the original eight routes in classic mode.
export const population=32,vehicles=48,through=6,rush=12
// Existing traffic uses IDs 0..5, resident drivers 6..37.
export const trafficId=slot=>slot<through?slot:slot+population
