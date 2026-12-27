/**
 * AUTO-GENERATED from shared/contract.json and shared/validator.js.
 * Run `node scripts/generate-contract.js` to refresh. Do not edit by hand.
 */

/**
 * @typedef {object} ErrorResponse
 * @property {string} error
 * @property {Array<Object<string, any>>} details
 */

/**
 * @typedef {object} PublicUser
 * @property {string} id
 * @property {string} name
 * @property {string} email
 * @property {string} createdAt
 */

/**
 * @typedef {object} AuthResponse
 * @property {string} token
 * @property {PublicUser} user
 */

/**
 * @typedef {object} HealthResponse
 * @property {string} status
 * @property {string} timestamp
 * @property {string} service
 * @property {string} environment
 * @property {Object<string, any>} features
 */

/**
 * @typedef {object} Budget
 * @property {string} userId
 * @property {number} monthlyIncome
 * @property {Object<string, any>} categories
 * @property {number} totalBudgeted
 * @property {Object<string, any>} percentages
 * @property {number} remaining
 * @property {string} createdAt
 * @property {string} updatedAt
 */

/**
 * @typedef {object} Expense
 * @property {string} id
 * @property {number} amount
 * @property {string} category
 * @property {string} description
 * @property {string} date
 * @property {string} userId
 * @property {string} createdAt
 */

/**
 * @typedef {object} Goal
 * @property {string} id
 * @property {string} userId
 * @property {string} name
 * @property {number} targetAmount
 * @property {number} currentAmount
 * @property {string} targetDate
 * @property {string} category
 * @property {number} progress
 * @property {number} remaining
 * @property {number} daysLeft
 * @property {number} monthlyTarget
 * @property {string} createdAt
 * @property {string} updatedAt
 */

/**
 * @typedef {object} Recommendation
 * @property {string} type
 * @property {string} category
 * @property {string} message
 * @property {string} priority
 */

/**
 * @typedef {object} Alert
 * @property {string} type
 * @property {string} category
 * @property {string} message
 * @property {number} amount
 * @property {number} budget
 */

/**
 * @typedef {object} DashboardSummary
 * @property {string} userId
 * @property {boolean} hasBudget
 * @property {Budget} budget
 * @property {Object<string, any>} totals
 * @property {Array<Object<string, any>>} categories
 * @property {Array<Goal>} goals
 * @property {Array<Expense>} recentExpenses
 * @property {Array<Alert>} alerts
 * @property {Array<Recommendation>} recommendations
 * @property {Array<Recommendation>} insights
 */

/**
 * @typedef {object} DashboardAnalytics
 * @property {Object<string, any> | null} budgetHealth
 * @property {Array<Object<string, any>>} spendingTrends
 * @property {Array<Object<string, any>>} categoryBreakdown
 * @property {Object<string, any>} monthlyComparison
 * @property {Object<string, any> | null} savingsRate
 * @property {Array<Alert>} alerts
 */

/**
 * @typedef {object} SpendingAnalysis
 * @property {number} totalSpent
 * @property {Object<string, any>} categoryTotals
 * @property {number} transactionCount
 * @property {number} averageTransaction
 * @property {Array<Object<string, any>>} topCategories
 */

/**
 * @typedef {object} ChatResponse
 * @property {string} response
 * @property {Array<string>} suggestions
 * @property {Array<unknown>} expenseCategories
 * @property {string} timestamp
 * @property {boolean} isAIResponse
 * @property {string} disclaimer
 */

/**
 * @typedef {object} NewsArticle
 * @property {string} id
 * @property {string} title
 * @property {string} description
 * @property {string | null} url
 * @property {string} source
 * @property {string} publishedAt
 * @property {string | null} urlToImage
 * @property {string} summary
 * @property {string} category
 * @property {string} impact
 */

/**
 * @typedef {object} MarketQuote
 * @property {string} symbol
 * @property {number} price
 * @property {number} change
 * @property {number} changePercent
 * @property {number | null} volume
 * @property {string} lastUpdated
 */

/**
 * @typedef {object} MarketCondition
 * @property {string} label
 * @property {string} tone
 * @property {string} summary
 * @property {string | null} asOf
 */

/**
 * @typedef {object} BlitzCategoryTarget
 * @property {string} id
 * @property {string} name
 * @property {string} icon
 * @property {number} recommended
 * @property {number} min
 * @property {number} max
 */

/**
 * @typedef {object} BlitzScenario
 * @property {string} id
 * @property {string} name
 * @property {string} description
 * @property {number} monthlyIncome
 * @property {Array<BlitzCategoryTarget>} categories
 */

/**
 * @typedef {object} BlitzBreakdownItem
 * @property {string} category
 * @property {string} label
 * @property {number} allocated
 * @property {number} recommended
 * @property {number} min
 * @property {number} max
 * @property {boolean} inRange
 * @property {number} points
 */

/**
 * @typedef {object} QuizPublicQuestion
 * @property {string} id
 * @property {string} difficulty
 * @property {string} category
 * @property {string} question
 * @property {Array<string>} options
 */

/**
 * @typedef {object} Achievement
 * @property {string} id
 * @property {string} name
 * @property {string} description
 * @property {string} icon
 * @property {boolean} unlocked
 */

/**
 * @typedef {object} GameStats
 * @property {number} totalGamesPlayed
 * @property {number} budgetBlitzHighScore
 * @property {number} quizBestScore
 * @property {number} quizQuestLevel
 * @property {number} averageScore
 * @property {Object<string, any>} gamesPlayed
 * @property {Array<Object<string, any>>} recentScores
 * @property {Array<Achievement>} achievements
 */

/**
 * @typedef {object} RegisterRequest
 * @property {string} name
 * @property {string} email
 * @property {string} password
 */

/**
 * @typedef {object} LoginRequest
 * @property {string} email
 * @property {string} password
 */

/**
 * @typedef {object} ClientErrorRequest
 * @property {string} message
 * @property {string} source
 * @property {string} stack
 * @property {Object<string, any>} context
 */

/**
 * @typedef {object} ChatRequest
 * @property {string} message
 * @property {Object<string, any>} context
 */

/**
 * @typedef {object} BudgetRequest
 * @property {string} userId
 * @property {number} monthlyIncome
 * @property {Object<string, any>} categories
 */

/**
 * @typedef {object} ExpensesRequest
 * @property {string} userId
 * @property {Array<Object<string, any>>} expenses
 */

/**
 * @typedef {object} GoalRequest
 * @property {string} userId
 * @property {Object<string, any>} goal
 */

/**
 * @typedef {object} GoalUpdateRequest
 * @property {number} addAmount
 * @property {number} currentAmount
 */

/**
 * @typedef {object} BlitzStartRequest
 * @property {string} scenarioId
 */

/**
 * @typedef {object} BlitzSubmitRequest
 * @property {string} gameId
 * @property {Object<string, any>} allocation
 */

/**
 * @typedef {object} QuizSubmitRequest
 * @property {Array<Object<string, any>>} answers
 * @property {string} difficulty
 */

/**
 * @typedef {object} LogoutResponse
 * @property {boolean} loggedOut
 */

/**
 * @typedef {object} DeleteAccountResponse
 * @property {boolean} deleted
 */

/**
 * @typedef {object} ClientErrorResponse
 * @property {boolean} received
 */

/**
 * @typedef {object} MeResponse
 * @property {PublicUser} user
 */

/**
 * @typedef {object} DeleteResponse
 * @property {boolean} deleted
 * @property {string} id
 */

/**
 * @typedef {object} BudgetResponse
 * @property {Budget} budget
 * @property {Object<string, any>} analysis
 * @property {Array<Recommendation>} recommendations
 */

/**
 * @typedef {object} ExpensesResponse
 * @property {Array<Expense>} expenses
 * @property {SpendingAnalysis} analysis
 * @property {Array<Recommendation>} insights
 */

/**
 * @typedef {object} GoalsResponse
 * @property {Array<Goal>} goals
 */

/**
 * @typedef {object} GoalMutationResponse
 * @property {Goal} goal
 * @property {Array<Recommendation>} recommendations
 */

/**
 * @typedef {object} FinancialNewsResponse
 * @property {Array<NewsArticle>} articles
 * @property {Array<string>} categories
 * @property {boolean} isLiveData
 * @property {string} source
 * @property {string} lastUpdated
 * @property {number} totalResults
 */

/**
 * @typedef {object} MarketResponse
 * @property {Array<MarketQuote>} data
 * @property {MarketCondition} condition
 * @property {boolean} isLiveData
 * @property {string} source
 * @property {string} lastUpdated
 */

/**
 * @typedef {object} BlitzScenariosResponse
 * @property {Array<BlitzScenario>} scenarios
 * @property {number} timeLimit
 */

/**
 * @typedef {object} BlitzStartResponse
 * @property {string} gameId
 * @property {BlitzScenario} scenario
 * @property {number} timeLimit
 * @property {string} instructions
 */

/**
 * @typedef {object} BlitzSubmitResponse
 * @property {number} score
 * @property {number} totalAllocated
 * @property {Array<BlitzBreakdownItem>} breakdown
 * @property {Array<Object<string, any>>} feedback
 * @property {string} rank
 * @property {Array<Achievement>} achievements
 * @property {number} bestScore
 * @property {Object<string, any>} scenario
 */

/**
 * @typedef {object} QuizQuestionsResponse
 * @property {Array<QuizPublicQuestion>} questions
 * @property {number} totalQuestions
 * @property {number} timePerQuestion
 * @property {Array<string>} categories
 * @property {Array<string>} difficulties
 */

/**
 * @typedef {object} QuizSubmitResponse
 * @property {number} score
 * @property {number} correct
 * @property {number} total
 * @property {number} percentage
 * @property {Array<Object<string, any>>} results
 * @property {string} rank
 * @property {string} difficulty
 * @property {Array<Achievement>} achievements
 * @property {number} bestScore
 */

/**
 * @typedef {object} LeaderboardResponse
 * @property {Array<Object<string, any>>} leaderboard
 * @property {number} totalPlayers
 */

export const CONTRACT = {
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "FinChatAdvisor API Contract",
  "version": "1.0.0",
  "auth": {
    "bearer": "Authorization: Bearer <token>",
    "anonymous": [
      "x-user-id",
      "x-user-name"
    ],
    "note": "Authenticated requests always use req.user.id; path params and x-user-id headers are ignored."
  },
  "definitions": {
    "ErrorResponse": {
      "type": "object",
      "required": [
        "error"
      ],
      "properties": {
        "error": {
          "type": "string"
        },
        "details": {
          "type": "array",
          "items": {
            "type": "object"
          }
        }
      }
    },
    "PublicUser": {
      "type": "object",
      "required": [
        "id",
        "name",
        "email",
        "createdAt"
      ],
      "properties": {
        "id": {
          "type": "string"
        },
        "name": {
          "type": "string"
        },
        "email": {
          "type": "string"
        },
        "createdAt": {
          "type": "string"
        }
      }
    },
    "AuthResponse": {
      "type": "object",
      "required": [
        "token",
        "user"
      ],
      "properties": {
        "token": {
          "type": "string",
          "minLength": 32
        },
        "user": {
          "$ref": "#/definitions/PublicUser"
        }
      }
    },
    "HealthResponse": {
      "type": "object",
      "required": [
        "status",
        "timestamp",
        "service",
        "environment",
        "features"
      ],
      "properties": {
        "status": {
          "type": "string"
        },
        "timestamp": {
          "type": "string"
        },
        "service": {
          "type": "string"
        },
        "environment": {
          "type": "string"
        },
        "features": {
          "type": "object",
          "required": [
            "ai",
            "news",
            "market",
            "authRequired"
          ],
          "properties": {
            "ai": {
              "type": "boolean"
            },
            "news": {
              "type": "boolean"
            },
            "market": {
              "type": "boolean"
            },
            "authRequired": {
              "type": "boolean"
            }
          }
        }
      }
    },
    "Budget": {
      "type": "object",
      "required": [
        "userId",
        "monthlyIncome",
        "categories",
        "totalBudgeted",
        "percentages",
        "remaining",
        "createdAt",
        "updatedAt"
      ],
      "properties": {
        "userId": {
          "type": "string"
        },
        "monthlyIncome": {
          "type": "number",
          "minimum": 0
        },
        "categories": {
          "type": "object",
          "additionalProperties": {
            "type": "number"
          }
        },
        "totalBudgeted": {
          "type": "number"
        },
        "percentages": {
          "type": "object",
          "additionalProperties": {
            "type": "number"
          }
        },
        "remaining": {
          "type": "number"
        },
        "createdAt": {
          "type": "string"
        },
        "updatedAt": {
          "type": "string"
        }
      }
    },
    "Expense": {
      "type": "object",
      "required": [
        "id",
        "amount",
        "category",
        "description",
        "date",
        "userId",
        "createdAt"
      ],
      "properties": {
        "id": {
          "type": "string"
        },
        "amount": {
          "type": "number",
          "minimum": 0
        },
        "category": {
          "type": "string"
        },
        "description": {
          "type": "string"
        },
        "date": {
          "type": "string"
        },
        "userId": {
          "type": "string"
        },
        "createdAt": {
          "type": "string"
        }
      }
    },
    "Goal": {
      "type": "object",
      "required": [
        "id",
        "userId",
        "name",
        "targetAmount",
        "currentAmount",
        "targetDate",
        "category",
        "progress",
        "remaining",
        "daysLeft",
        "monthlyTarget",
        "createdAt"
      ],
      "properties": {
        "id": {
          "type": "string"
        },
        "userId": {
          "type": "string"
        },
        "name": {
          "type": "string"
        },
        "targetAmount": {
          "type": "number",
          "minimum": 0
        },
        "currentAmount": {
          "type": "number",
          "minimum": 0
        },
        "targetDate": {
          "type": "string"
        },
        "category": {
          "type": "string"
        },
        "progress": {
          "type": "number"
        },
        "remaining": {
          "type": "number"
        },
        "daysLeft": {
          "type": "number"
        },
        "monthlyTarget": {
          "type": "number"
        },
        "createdAt": {
          "type": "string"
        },
        "updatedAt": {
          "type": "string"
        }
      }
    },
    "Recommendation": {
      "type": "object",
      "required": [
        "type",
        "message"
      ],
      "properties": {
        "type": {
          "type": "string"
        },
        "category": {
          "type": "string"
        },
        "message": {
          "type": "string"
        },
        "priority": {
          "type": "string"
        }
      }
    },
    "Alert": {
      "type": "object",
      "required": [
        "type",
        "category",
        "message",
        "amount",
        "budget"
      ],
      "properties": {
        "type": {
          "type": "string",
          "enum": [
            "danger",
            "warning"
          ]
        },
        "category": {
          "type": "string"
        },
        "message": {
          "type": "string"
        },
        "amount": {
          "type": "number"
        },
        "budget": {
          "type": "number"
        }
      }
    },
    "DashboardSummary": {
      "type": "object",
      "required": [
        "userId",
        "hasBudget",
        "budget",
        "totals",
        "categories",
        "goals",
        "recentExpenses",
        "alerts",
        "recommendations",
        "insights"
      ],
      "properties": {
        "userId": {
          "type": "string"
        },
        "hasBudget": {
          "type": "boolean"
        },
        "budget": {
          "type": [
            "object",
            "null"
          ],
          "$ref": "#/definitions/Budget"
        },
        "totals": {
          "type": "object",
          "required": [
            "monthlyIncome",
            "totalBudgeted",
            "totalSpent",
            "remaining",
            "savingsRate",
            "plannedSavingsRate",
            "healthScore"
          ],
          "properties": {
            "monthlyIncome": {
              "type": "number"
            },
            "totalBudgeted": {
              "type": "number"
            },
            "totalSpent": {
              "type": "number"
            },
            "remaining": {
              "type": "number"
            },
            "savingsRate": {
              "type": "number"
            },
            "plannedSavingsRate": {
              "type": "number"
            },
            "healthScore": {
              "type": [
                "number",
                "null"
              ]
            }
          }
        },
        "categories": {
          "type": "array",
          "items": {
            "type": "object",
            "required": [
              "key",
              "budgeted",
              "spent"
            ],
            "properties": {
              "key": {
                "type": "string"
              },
              "budgeted": {
                "type": "number"
              },
              "spent": {
                "type": "number"
              }
            }
          }
        },
        "goals": {
          "type": "array",
          "items": {
            "$ref": "#/definitions/Goal"
          }
        },
        "recentExpenses": {
          "type": "array",
          "items": {
            "$ref": "#/definitions/Expense"
          }
        },
        "alerts": {
          "type": "array",
          "items": {
            "$ref": "#/definitions/Alert"
          }
        },
        "recommendations": {
          "type": "array",
          "items": {
            "$ref": "#/definitions/Recommendation"
          }
        },
        "insights": {
          "type": "array",
          "items": {
            "$ref": "#/definitions/Recommendation"
          }
        }
      }
    },
    "DashboardAnalytics": {
      "type": "object",
      "required": [
        "budgetHealth",
        "spendingTrends",
        "categoryBreakdown",
        "monthlyComparison",
        "savingsRate",
        "alerts"
      ],
      "properties": {
        "budgetHealth": {
          "type": [
            "object",
            "null"
          ],
          "required": [
            "score",
            "status",
            "factors"
          ],
          "properties": {
            "score": {
              "type": "number"
            },
            "status": {
              "type": "string"
            },
            "factors": {
              "type": "object"
            }
          }
        },
        "spendingTrends": {
          "type": "array",
          "items": {
            "type": "object",
            "required": [
              "month",
              "amount"
            ],
            "properties": {
              "month": {
                "type": "string"
              },
              "amount": {
                "type": "number"
              }
            }
          }
        },
        "categoryBreakdown": {
          "type": "array",
          "items": {
            "type": "object",
            "required": [
              "category",
              "amount",
              "percentage"
            ],
            "properties": {
              "category": {
                "type": "string"
              },
              "amount": {
                "type": "number"
              },
              "percentage": {
                "type": "number"
              }
            }
          }
        },
        "monthlyComparison": {
          "type": "object",
          "required": [
            "currentMonth",
            "lastMonth",
            "change",
            "changePercent"
          ],
          "properties": {
            "currentMonth": {
              "type": "object"
            },
            "lastMonth": {
              "type": "object"
            },
            "change": {
              "type": "number"
            },
            "changePercent": {
              "type": "number"
            }
          }
        },
        "savingsRate": {
          "type": [
            "object",
            "null"
          ],
          "required": [
            "planned",
            "actual",
            "rate",
            "target"
          ],
          "properties": {
            "planned": {
              "type": "number"
            },
            "actual": {
              "type": "number"
            },
            "rate": {
              "type": "number"
            },
            "target": {
              "type": "number"
            }
          }
        },
        "alerts": {
          "type": "array",
          "items": {
            "$ref": "#/definitions/Alert"
          }
        }
      }
    },
    "SpendingAnalysis": {
      "type": "object",
      "required": [
        "totalSpent",
        "categoryTotals",
        "transactionCount",
        "averageTransaction",
        "topCategories"
      ],
      "properties": {
        "totalSpent": {
          "type": "number"
        },
        "categoryTotals": {
          "type": "object"
        },
        "transactionCount": {
          "type": "number"
        },
        "averageTransaction": {
          "type": "number"
        },
        "topCategories": {
          "type": "array",
          "items": {
            "type": "object",
            "required": [
              "category",
              "amount"
            ],
            "properties": {
              "category": {
                "type": "string"
              },
              "amount": {
                "type": "number"
              }
            }
          }
        }
      }
    },
    "ChatResponse": {
      "type": "object",
      "required": [
        "response",
        "suggestions",
        "expenseCategories",
        "timestamp",
        "isAIResponse",
        "disclaimer"
      ],
      "properties": {
        "response": {
          "type": "string"
        },
        "suggestions": {
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        "expenseCategories": {
          "type": "array"
        },
        "timestamp": {
          "type": "string"
        },
        "isAIResponse": {
          "type": "boolean"
        },
        "disclaimer": {
          "type": "string"
        }
      }
    },
    "NewsArticle": {
      "type": "object",
      "required": [
        "id",
        "title",
        "description",
        "url",
        "source",
        "publishedAt",
        "urlToImage",
        "summary",
        "category",
        "impact"
      ],
      "properties": {
        "id": {
          "type": "string"
        },
        "title": {
          "type": "string"
        },
        "description": {
          "type": "string"
        },
        "url": {
          "type": [
            "string",
            "null"
          ]
        },
        "source": {
          "type": "string"
        },
        "publishedAt": {
          "type": "string"
        },
        "urlToImage": {
          "type": [
            "string",
            "null"
          ]
        },
        "summary": {
          "type": "string"
        },
        "category": {
          "type": "string"
        },
        "impact": {
          "type": "string",
          "enum": [
            "high",
            "medium",
            "low"
          ]
        }
      }
    },
    "MarketQuote": {
      "type": "object",
      "required": [
        "symbol",
        "price",
        "change",
        "changePercent",
        "volume",
        "lastUpdated"
      ],
      "properties": {
        "symbol": {
          "type": "string"
        },
        "price": {
          "type": "number"
        },
        "change": {
          "type": "number"
        },
        "changePercent": {
          "type": "number"
        },
        "volume": {
          "type": [
            "number",
            "null"
          ]
        },
        "lastUpdated": {
          "type": "string"
        }
      }
    },
    "MarketCondition": {
      "type": "object",
      "required": [
        "label",
        "tone",
        "summary"
      ],
      "properties": {
        "label": {
          "type": "string"
        },
        "tone": {
          "type": "string",
          "enum": [
            "positive",
            "negative",
            "neutral"
          ]
        },
        "summary": {
          "type": "string"
        },
        "asOf": {
          "type": [
            "string",
            "null"
          ]
        }
      }
    },
    "BlitzCategoryTarget": {
      "type": "object",
      "required": [
        "id",
        "name",
        "icon",
        "recommended",
        "min",
        "max"
      ],
      "properties": {
        "id": {
          "type": "string"
        },
        "name": {
          "type": "string"
        },
        "icon": {
          "type": "string"
        },
        "recommended": {
          "type": "number"
        },
        "min": {
          "type": "number"
        },
        "max": {
          "type": "number"
        }
      }
    },
    "BlitzScenario": {
      "type": "object",
      "required": [
        "id",
        "name",
        "description",
        "monthlyIncome",
        "categories"
      ],
      "properties": {
        "id": {
          "type": "string"
        },
        "name": {
          "type": "string"
        },
        "description": {
          "type": "string"
        },
        "monthlyIncome": {
          "type": "number"
        },
        "categories": {
          "type": "array",
          "items": {
            "$ref": "#/definitions/BlitzCategoryTarget"
          }
        }
      }
    },
    "BlitzBreakdownItem": {
      "type": "object",
      "required": [
        "category",
        "label",
        "allocated",
        "recommended",
        "min",
        "max",
        "inRange",
        "points"
      ],
      "properties": {
        "category": {
          "type": "string"
        },
        "label": {
          "type": "string"
        },
        "allocated": {
          "type": "number"
        },
        "recommended": {
          "type": "number"
        },
        "min": {
          "type": "number"
        },
        "max": {
          "type": "number"
        },
        "inRange": {
          "type": "boolean"
        },
        "points": {
          "type": "number"
        }
      }
    },
    "QuizPublicQuestion": {
      "type": "object",
      "required": [
        "id",
        "difficulty",
        "category",
        "question",
        "options"
      ],
      "properties": {
        "id": {
          "type": "string"
        },
        "difficulty": {
          "type": "string"
        },
        "category": {
          "type": "string"
        },
        "question": {
          "type": "string"
        },
        "options": {
          "type": "array",
          "items": {
            "type": "string"
          }
        }
      }
    },
    "Achievement": {
      "type": "object",
      "required": [
        "id",
        "name",
        "description",
        "icon",
        "unlocked"
      ],
      "properties": {
        "id": {
          "type": "string"
        },
        "name": {
          "type": "string"
        },
        "description": {
          "type": "string"
        },
        "icon": {
          "type": "string"
        },
        "unlocked": {
          "type": "boolean"
        }
      }
    },
    "GameStats": {
      "type": "object",
      "required": [
        "totalGamesPlayed",
        "budgetBlitzHighScore",
        "quizBestScore",
        "quizQuestLevel",
        "averageScore",
        "gamesPlayed",
        "recentScores",
        "achievements"
      ],
      "properties": {
        "totalGamesPlayed": {
          "type": "number"
        },
        "budgetBlitzHighScore": {
          "type": "number"
        },
        "quizBestScore": {
          "type": "number"
        },
        "quizQuestLevel": {
          "type": "number"
        },
        "averageScore": {
          "type": "number"
        },
        "gamesPlayed": {
          "type": "object"
        },
        "recentScores": {
          "type": "array",
          "items": {
            "type": "object"
          }
        },
        "achievements": {
          "type": "array",
          "items": {
            "$ref": "#/definitions/Achievement"
          }
        }
      }
    }
  },
  "endpoints": {
    "GET /health": {
      "auth": false,
      "response": "HealthResponse"
    },
    "POST /api/auth/register": {
      "auth": false,
      "request": "RegisterRequest",
      "response": "AuthResponse"
    },
    "POST /api/auth/login": {
      "auth": false,
      "request": "LoginRequest",
      "response": "AuthResponse"
    },
    "GET /api/auth/me": {
      "auth": true,
      "response": "MeResponse"
    },
    "POST /api/auth/logout": {
      "auth": true,
      "response": "LogoutResponse"
    },
    "DELETE /api/auth/account": {
      "auth": true,
      "response": "DeleteAccountResponse"
    },
    "POST /api/errors": {
      "auth": false,
      "request": "ClientErrorRequest",
      "response": "ClientErrorResponse"
    },
    "POST /api/chat": {
      "auth": "optional",
      "request": "ChatRequest",
      "response": "ChatResponse"
    },
    "GET /api/news/financial": {
      "auth": false,
      "response": "FinancialNewsResponse"
    },
    "GET /api/news/market": {
      "auth": false,
      "response": "MarketResponse"
    },
    "POST /api/dashboard/budget": {
      "auth": "optional",
      "request": "BudgetRequest",
      "response": "BudgetResponse"
    },
    "GET /api/dashboard/budget/:userId": {
      "auth": "optional",
      "response": "BudgetResponse"
    },
    "POST /api/dashboard/expenses": {
      "auth": "optional",
      "request": "ExpensesRequest",
      "response": "ExpensesResponse"
    },
    "GET /api/dashboard/expenses/:userId": {
      "auth": "optional",
      "response": "ExpensesResponse"
    },
    "DELETE /api/dashboard/expenses/:userId/:expenseId": {
      "auth": "optional",
      "response": "DeleteResponse"
    },
    "GET /api/dashboard/goals/:userId": {
      "auth": "optional",
      "response": "GoalsResponse"
    },
    "POST /api/dashboard/goals": {
      "auth": "optional",
      "request": "GoalRequest",
      "response": "GoalMutationResponse"
    },
    "PATCH /api/dashboard/goals/:userId/:goalId": {
      "auth": "optional",
      "request": "GoalUpdateRequest",
      "response": "GoalMutationResponse"
    },
    "DELETE /api/dashboard/goals/:userId/:goalId": {
      "auth": "optional",
      "response": "DeleteResponse"
    },
    "GET /api/dashboard/analytics/:userId": {
      "auth": "optional",
      "response": "DashboardAnalytics"
    },
    "GET /api/dashboard/summary/:userId": {
      "auth": "optional",
      "response": "DashboardSummary"
    },
    "POST /api/dashboard/sample": {
      "auth": "optional",
      "response": "DashboardSummary"
    },
    "GET /api/games/budget-blitz/scenarios": {
      "auth": "optional",
      "response": "BlitzScenariosResponse"
    },
    "POST /api/games/budget-blitz/start": {
      "auth": "optional",
      "request": "BlitzStartRequest",
      "response": "BlitzStartResponse"
    },
    "POST /api/games/budget-blitz/submit": {
      "auth": "optional",
      "request": "BlitzSubmitRequest",
      "response": "BlitzSubmitResponse"
    },
    "GET /api/games/quiz-quest/questions": {
      "auth": "optional",
      "response": "QuizQuestionsResponse"
    },
    "POST /api/games/quiz-quest/submit": {
      "auth": "optional",
      "request": "QuizSubmitRequest",
      "response": "QuizSubmitResponse"
    },
    "GET /api/games/leaderboard": {
      "auth": false,
      "response": "LeaderboardResponse"
    },
    "GET /api/games/stats/:userId": {
      "auth": "optional",
      "response": "GameStats"
    }
  },
  "requestSchemas": {
    "RegisterRequest": {
      "type": "object",
      "required": [
        "name",
        "email",
        "password"
      ],
      "properties": {
        "name": {
          "type": "string",
          "minLength": 1,
          "maxLength": 60
        },
        "email": {
          "type": "string"
        },
        "password": {
          "type": "string",
          "minLength": 8,
          "maxLength": 128
        }
      }
    },
    "LoginRequest": {
      "type": "object",
      "required": [
        "email",
        "password"
      ],
      "properties": {
        "email": {
          "type": "string"
        },
        "password": {
          "type": "string"
        }
      }
    },
    "ClientErrorRequest": {
      "type": "object",
      "required": [
        "message"
      ],
      "properties": {
        "message": {
          "type": "string",
          "minLength": 1,
          "maxLength": 500
        },
        "source": {
          "type": "string",
          "enum": [
            "web",
            "mobile",
            "server"
          ]
        },
        "stack": {
          "type": "string"
        },
        "context": {
          "type": "object"
        }
      }
    },
    "ChatRequest": {
      "type": "object",
      "required": [
        "message"
      ],
      "properties": {
        "message": {
          "type": "string",
          "minLength": 1,
          "maxLength": 1000
        },
        "context": {
          "type": "object"
        }
      }
    },
    "BudgetRequest": {
      "type": "object",
      "required": [
        "monthlyIncome",
        "categories"
      ],
      "properties": {
        "userId": {
          "type": "string"
        },
        "monthlyIncome": {
          "type": "number",
          "minimum": 0
        },
        "categories": {
          "type": "object",
          "additionalProperties": {
            "type": "number"
          }
        }
      }
    },
    "ExpensesRequest": {
      "type": "object",
      "required": [
        "expenses"
      ],
      "properties": {
        "userId": {
          "type": "string"
        },
        "expenses": {
          "type": "array",
          "minItems": 1,
          "items": {
            "type": "object",
            "required": [
              "amount",
              "category",
              "description",
              "date"
            ],
            "properties": {
              "id": {
                "type": "string"
              },
              "amount": {
                "type": "number",
                "minimum": 0
              },
              "category": {
                "type": "string"
              },
              "description": {
                "type": "string"
              },
              "date": {
                "type": "string"
              }
            }
          }
        }
      }
    },
    "GoalRequest": {
      "type": "object",
      "required": [
        "goal"
      ],
      "properties": {
        "userId": {
          "type": "string"
        },
        "goal": {
          "type": "object",
          "required": [
            "name",
            "targetAmount",
            "targetDate",
            "category"
          ],
          "properties": {
            "name": {
              "type": "string"
            },
            "targetAmount": {
              "type": "number"
            },
            "currentAmount": {
              "type": "number"
            },
            "targetDate": {
              "type": "string"
            },
            "category": {
              "type": "string"
            }
          }
        }
      }
    },
    "GoalUpdateRequest": {
      "type": "object",
      "properties": {
        "addAmount": {
          "type": "number",
          "minimum": 0
        },
        "currentAmount": {
          "type": "number",
          "minimum": 0
        }
      }
    },
    "BlitzStartRequest": {
      "type": "object",
      "properties": {
        "scenarioId": {
          "type": "string"
        }
      }
    },
    "BlitzSubmitRequest": {
      "type": "object",
      "required": [
        "gameId",
        "allocation"
      ],
      "properties": {
        "gameId": {
          "type": "string"
        },
        "allocation": {
          "type": "object",
          "additionalProperties": {
            "type": "number"
          }
        }
      }
    },
    "QuizSubmitRequest": {
      "type": "object",
      "required": [
        "answers"
      ],
      "properties": {
        "answers": {
          "type": "array",
          "minItems": 1,
          "items": {
            "type": "object",
            "required": [
              "questionId",
              "answer",
              "timeTaken"
            ],
            "properties": {
              "questionId": {
                "type": "string"
              },
              "answer": {
                "type": [
                  "string",
                  "number"
                ]
              },
              "timeTaken": {
                "type": "number",
                "minimum": 0
              }
            }
          }
        },
        "difficulty": {
          "type": "string"
        }
      }
    }
  },
  "responseSchemas": {
    "LogoutResponse": {
      "type": "object",
      "required": [
        "loggedOut"
      ],
      "properties": {
        "loggedOut": {
          "type": "boolean"
        }
      }
    },
    "DeleteAccountResponse": {
      "type": "object",
      "required": [
        "deleted"
      ],
      "properties": {
        "deleted": {
          "type": "boolean"
        }
      }
    },
    "ClientErrorResponse": {
      "type": "object",
      "required": [
        "received"
      ],
      "properties": {
        "received": {
          "type": "boolean"
        }
      }
    },
    "MeResponse": {
      "type": "object",
      "required": [
        "user"
      ],
      "properties": {
        "user": {
          "$ref": "#/definitions/PublicUser"
        }
      }
    },
    "DeleteResponse": {
      "type": "object",
      "required": [
        "deleted",
        "id"
      ],
      "properties": {
        "deleted": {
          "type": "boolean"
        },
        "id": {
          "type": "string"
        }
      }
    },
    "BudgetResponse": {
      "type": "object",
      "required": [
        "budget",
        "analysis",
        "recommendations"
      ],
      "properties": {
        "budget": {
          "$ref": "#/definitions/Budget"
        },
        "analysis": {
          "type": "object",
          "required": [
            "totalAllocated",
            "allocationRate",
            "categoryAnalysis",
            "healthScore"
          ],
          "properties": {
            "totalAllocated": {
              "type": "number"
            },
            "allocationRate": {
              "type": "number"
            },
            "categoryAnalysis": {
              "type": "object"
            },
            "healthScore": {
              "type": "number"
            }
          }
        },
        "recommendations": {
          "type": "array",
          "items": {
            "$ref": "#/definitions/Recommendation"
          }
        }
      }
    },
    "ExpensesResponse": {
      "type": "object",
      "required": [
        "expenses",
        "analysis",
        "insights"
      ],
      "properties": {
        "expenses": {
          "type": "array",
          "items": {
            "$ref": "#/definitions/Expense"
          }
        },
        "analysis": {
          "$ref": "#/definitions/SpendingAnalysis"
        },
        "insights": {
          "type": "array",
          "items": {
            "$ref": "#/definitions/Recommendation"
          }
        }
      }
    },
    "GoalsResponse": {
      "type": "object",
      "required": [
        "goals"
      ],
      "properties": {
        "goals": {
          "type": "array",
          "items": {
            "$ref": "#/definitions/Goal"
          }
        }
      }
    },
    "GoalMutationResponse": {
      "type": "object",
      "required": [
        "goal",
        "recommendations"
      ],
      "properties": {
        "goal": {
          "$ref": "#/definitions/Goal"
        },
        "recommendations": {
          "type": "array",
          "items": {
            "$ref": "#/definitions/Recommendation"
          }
        }
      }
    },
    "FinancialNewsResponse": {
      "type": "object",
      "required": [
        "articles",
        "categories",
        "isLiveData",
        "source",
        "lastUpdated",
        "totalResults"
      ],
      "properties": {
        "articles": {
          "type": "array",
          "items": {
            "$ref": "#/definitions/NewsArticle"
          }
        },
        "categories": {
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        "isLiveData": {
          "type": "boolean"
        },
        "source": {
          "type": "string"
        },
        "lastUpdated": {
          "type": "string"
        },
        "totalResults": {
          "type": "number"
        }
      }
    },
    "MarketResponse": {
      "type": "object",
      "required": [
        "data",
        "isLiveData",
        "source",
        "lastUpdated"
      ],
      "properties": {
        "data": {
          "type": "array",
          "items": {
            "$ref": "#/definitions/MarketQuote"
          }
        },
        "condition": {
          "$ref": "#/definitions/MarketCondition"
        },
        "isLiveData": {
          "type": "boolean"
        },
        "source": {
          "type": "string"
        },
        "lastUpdated": {
          "type": "string"
        }
      }
    },
    "BlitzScenariosResponse": {
      "type": "object",
      "required": [
        "scenarios",
        "timeLimit"
      ],
      "properties": {
        "scenarios": {
          "type": "array",
          "items": {
            "$ref": "#/definitions/BlitzScenario"
          }
        },
        "timeLimit": {
          "type": "number"
        }
      }
    },
    "BlitzStartResponse": {
      "type": "object",
      "required": [
        "gameId",
        "scenario",
        "timeLimit",
        "instructions"
      ],
      "properties": {
        "gameId": {
          "type": "string"
        },
        "scenario": {
          "$ref": "#/definitions/BlitzScenario"
        },
        "timeLimit": {
          "type": "number"
        },
        "instructions": {
          "type": "string"
        }
      }
    },
    "BlitzSubmitResponse": {
      "type": "object",
      "required": [
        "score",
        "totalAllocated",
        "breakdown",
        "feedback",
        "rank",
        "achievements",
        "bestScore",
        "scenario"
      ],
      "properties": {
        "score": {
          "type": "number"
        },
        "totalAllocated": {
          "type": "number"
        },
        "breakdown": {
          "type": "array",
          "items": {
            "$ref": "#/definitions/BlitzBreakdownItem"
          }
        },
        "feedback": {
          "type": "array",
          "items": {
            "type": "object",
            "required": [
              "type",
              "message"
            ],
            "properties": {
              "type": {
                "type": "string"
              },
              "message": {
                "type": "string"
              }
            }
          }
        },
        "rank": {
          "type": "string"
        },
        "achievements": {
          "type": "array",
          "items": {
            "$ref": "#/definitions/Achievement"
          }
        },
        "bestScore": {
          "type": "number"
        },
        "scenario": {
          "type": "object"
        }
      }
    },
    "QuizQuestionsResponse": {
      "type": "object",
      "required": [
        "questions",
        "totalQuestions",
        "timePerQuestion",
        "categories",
        "difficulties"
      ],
      "properties": {
        "questions": {
          "type": "array",
          "items": {
            "$ref": "#/definitions/QuizPublicQuestion"
          }
        },
        "totalQuestions": {
          "type": "number"
        },
        "timePerQuestion": {
          "type": "number"
        },
        "categories": {
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        "difficulties": {
          "type": "array",
          "items": {
            "type": "string"
          }
        }
      }
    },
    "QuizSubmitResponse": {
      "type": "object",
      "required": [
        "score",
        "correct",
        "total",
        "percentage",
        "results",
        "rank",
        "difficulty",
        "achievements",
        "bestScore"
      ],
      "properties": {
        "score": {
          "type": "number"
        },
        "correct": {
          "type": "number"
        },
        "total": {
          "type": "number"
        },
        "percentage": {
          "type": "number"
        },
        "results": {
          "type": "array",
          "items": {
            "type": "object"
          }
        },
        "rank": {
          "type": "string"
        },
        "difficulty": {
          "type": "string"
        },
        "achievements": {
          "type": "array",
          "items": {
            "$ref": "#/definitions/Achievement"
          }
        },
        "bestScore": {
          "type": "number"
        }
      }
    },
    "LeaderboardResponse": {
      "type": "object",
      "required": [
        "leaderboard",
        "totalPlayers"
      ],
      "properties": {
        "leaderboard": {
          "type": "array",
          "items": {
            "type": "object",
            "required": [
              "userId",
              "score",
              "game"
            ],
            "properties": {
              "userId": {
                "type": "string"
              },
              "score": {
                "type": "number"
              },
              "game": {
                "type": "string"
              }
            }
          }
        },
        "totalPlayers": {
          "type": "number"
        }
      }
    }
  }
};

/**
 * Framework-agnostic JSON Schema (draft-07 subset) validator and endpoint
 * helper shared by the server, web client and mobile app.
 *
 * The canonical contract lives in shared/contract.json. Browser bundles get a
 * generated copy from scripts/generate-contract.js because Create React App
 * forbids imports outside client/src.
 */

function resolveRef(contract, ref) {
  if (!ref || !ref.startsWith('#/')) return null;
  return ref
    .slice(2)
    .split('/')
    .reduce((node, key) => (node && node[key] !== undefined ? node[key] : null), contract);
}

function matchesType(value, expected) {
  if (Array.isArray(expected)) return expected.some((type) => matchesType(value, type));
  switch (expected) {
    case 'object':
      return value !== null && typeof value === 'object' && !Array.isArray(value);
    case 'array':
      return Array.isArray(value);
    case 'null':
      return value === null;
    case 'integer':
      return Number.isInteger(value);
    case 'number':
      return typeof value === 'number' && Number.isFinite(value);
    case 'boolean':
      return typeof value === 'boolean';
    case 'string':
      return typeof value === 'string';
    default:
      return true;
  }
}

function validateValue(contract, schema, value, path = '$', seen = new Set()) {
  const errors = [];
  if (!schema || typeof schema !== 'object') return errors;

  if (schema.$ref) {
    const target = resolveRef(contract, schema.$ref);
    if (!target) return [`${path}: unresolved $ref ${schema.$ref}`];
    if (seen.has(schema.$ref)) return errors;
    const nextSeen = new Set(seen);
    nextSeen.add(schema.$ref);
    errors.push(...validateValue(contract, target, value, path, nextSeen));
  }

  if (schema.type && !matchesType(value, schema.type)) {
    errors.push(
      `${path}: expected ${Array.isArray(schema.type) ? schema.type.join(' | ') : schema.type}, got ${value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value}`,
    );
    return errors;
  }

  if (schema.enum && !schema.enum.includes(value)) {
    errors.push(`${path}: expected one of ${schema.enum.join(', ')}`);
  }
  if (typeof value === 'number') {
    if (schema.minimum !== undefined && value < schema.minimum)
      errors.push(`${path}: must be >= ${schema.minimum}`);
    if (schema.maximum !== undefined && value > schema.maximum)
      errors.push(`${path}: must be <= ${schema.maximum}`);
  }
  if (typeof value === 'string') {
    if (schema.minLength !== undefined && value.length < schema.minLength)
      errors.push(`${path}: length must be >= ${schema.minLength}`);
    if (schema.maxLength !== undefined && value.length > schema.maxLength)
      errors.push(`${path}: length must be <= ${schema.maxLength}`);
  }

  if (Array.isArray(value)) {
    if (schema.minItems !== undefined && value.length < schema.minItems)
      errors.push(`${path}: expected at least ${schema.minItems} items`);
    if (schema.maxItems !== undefined && value.length > schema.maxItems)
      errors.push(`${path}: expected at most ${schema.maxItems} items`);
    if (schema.items) {
      value.forEach((item, index) => {
        errors.push(...validateValue(contract, schema.items, item, `${path}[${index}]`, seen));
      });
    }
  }

  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    for (const key of schema.required || []) {
      if (!(key in value)) errors.push(`${path}.${key}: required`);
    }
    const properties = schema.properties || {};
    for (const [key, childValue] of Object.entries(value)) {
      if (properties[key]) {
        errors.push(
          ...validateValue(contract, properties[key], childValue, `${path}.${key}`, seen),
        );
      } else if (schema.additionalProperties === false) {
        errors.push(`${path}.${key}: unexpected property`);
      } else if (schema.additionalProperties && typeof schema.additionalProperties === 'object') {
        errors.push(
          ...validateValue(
            contract,
            schema.additionalProperties,
            childValue,
            `${path}.${key}`,
            seen,
          ),
        );
      }
    }
  }

  return errors;
}

function collectSchemas(contract) {
  return {
    ...contract.definitions,
    ...contract.requestSchemas,
    ...contract.responseSchemas,
  };
}

function checkRefs(contract) {
  const errors = [];
  const schemas = collectSchemas(contract);
  const walk = (node, label) => {
    if (!node || typeof node !== 'object') return;
    if (node.$ref && !resolveRef(contract, node.$ref)) {
      errors.push(`${label}: unresolved $ref ${node.$ref}`);
    }
    for (const [key, value] of Object.entries(node)) {
      if (key === '$ref') continue;
      if (Array.isArray(value)) value.forEach((item, i) => walk(item, `${label}.${key}[${i}]`));
      else if (value && typeof value === 'object') walk(value, `${label}.${key}`);
    }
  };
  for (const [name, schema] of Object.entries(schemas)) walk(schema, name);
  for (const [name, endpoint] of Object.entries(contract.endpoints)) {
    if (endpoint.response && !schemas[endpoint.response])
      errors.push(`${name}: unknown response schema ${endpoint.response}`);
    if (endpoint.request && !schemas[endpoint.request])
      errors.push(`${name}: unknown request schema ${endpoint.request}`);
  }
  return errors;
}

function getSchema(contract, name) {
  return collectSchemas(contract)[name] || null;
}

function validateResponse(contract, schemaName, value) {
  const schema = getSchema(contract, schemaName);
  if (!schema) return [`Unknown response schema: ${schemaName}`];
  return validateValue(contract, schema, value, schemaName);
}

function validateRequest(contract, schemaName, value) {
  const schema = getSchema(contract, schemaName);
  if (!schema) return [`Unknown request schema: ${schemaName}`];
  return validateValue(contract, schema, value, schemaName);
}

/** Build a client URL from a contract path template, e.g. /api/dashboard/summary/:userId. */
function endpoint(pathTemplate, params = {}) {
  return pathTemplate.replace(/:([A-Za-z0-9_]+)/g, (_, key) => {
    if (params[key] === undefined) throw new Error(`Missing path parameter: ${key}`);
    return encodeURIComponent(String(params[key]));
  });
}

/** Return the path template for a "METHOD /path" contract key. */
function endpointPath(contract, key) {
  const match = Object.keys(contract.endpoints).find(
    (entry) => entry === key || entry.endsWith(` ${key}`),
  );
  if (!match) throw new Error(`Unknown endpoint: ${key}`);
  return match.split(' ').slice(1).join(' ');
}

export { resolveRef, validateValue, checkRefs, getSchema, validateResponse, validateRequest, endpoint, endpointPath };

export default CONTRACT;
