import {
  OpenAPIRegistry,
  OpenApiGeneratorV3,
  extendZodWithOpenApi,
} from "@asteasolutions/zod-to-openapi";
import { z } from "@/lib/zod";
import {
  RegisterSchema,
  LoginSchema,
  RefreshTokenSchema,
} from "@/validators/requests/auth.validator";
import {
  FundWalletSchema,
  TransferSchema,
  WithdrawSchema,
} from "@/validators/requests/wallet.validator";
import { SafeUserSchema } from "@/validators/schemas/user.schema";
import {
  WalletSchema,
  TransactionSchema,
} from "@/validators/schemas/wallet.schema";

extendZodWithOpenApi(z);

const registry = new OpenAPIRegistry();

const bearerAuth = registry.registerComponent("securitySchemes", "bearerAuth", {
  type: "http",
  scheme: "bearer",
  bearerFormat: "JWT",
});

const security = [{ [bearerAuth.name]: [] }];

const ErrorResponse = z
  .object({ success: z.literal(false), message: z.string() })
  .openapi("ErrorResponse");

const ok = <T extends z.ZodTypeAny>(name: string, dataSchema: T) =>
  z
    .object({ success: z.literal(true), message: z.string(), data: dataSchema })
    .openapi(name);

const TokenPairSchema = z
  .object({ access_token: z.string(), refresh_token: z.string() })
  .openapi("TokenPair");

// Auth Endpoints

registry.registerPath({
  method: "post",
  path: "/api/v1/auth/register",
  tags: ["Auth"],
  summary: "Create a new account (Karma blacklist check runs here)",
  request: {
    body: {
      content: {
        "application/json": {
          schema: RegisterSchema.openapi("RegisterRequest"),
        },
      },
    },
  },
  responses: {
    201: {
      description: "Account created",
      content: {
        "application/json": {
          schema: ok(
            "RegisterResponse",
            z.object({
              user: SafeUserSchema.openapi("SafeUser"),
              tokens: TokenPairSchema,
            }),
          ),
        },
      },
    },
    403: {
      description: "Identity is blacklisted",
      content: { "application/json": { schema: ErrorResponse } },
    },
    409: {
      description: "Email already registered",
      content: { "application/json": { schema: ErrorResponse } },
    },
    422: {
      description: "Validation error",
      content: { "application/json": { schema: ErrorResponse } },
    },
  },
});

registry.registerPath({
  method: "post",
  path: "/api/v1/auth/login",
  tags: ["Auth"],
  summary: "Login and receive token pair",
  request: {
    body: {
      content: {
        "application/json": { schema: LoginSchema.openapi("LoginRequest") },
      },
    },
  },
  responses: {
    200: {
      description: "Login successful",
      content: {
        "application/json": {
          schema: ok(
            "LoginResponse",
            z.object({ user: SafeUserSchema, tokens: TokenPairSchema }),
          ),
        },
      },
    },
    401: {
      description: "Invalid credentials",
      content: { "application/json": { schema: ErrorResponse } },
    },
  },
});

registry.registerPath({
  method: "post",
  path: "/api/v1/auth/refresh",
  tags: ["Auth"],
  summary: "Exchange a refresh token for a new token pair",
  request: {
    body: {
      content: {
        "application/json": {
          schema: RefreshTokenSchema.openapi("RefreshRequest"),
        },
      },
    },
  },
  responses: {
    200: {
      description: "Token refreshed",
      content: {
        "application/json": { schema: ok("RefreshResponse", TokenPairSchema) },
      },
    },
    401: {
      description: "Invalid or expired refresh token",
      content: { "application/json": { schema: ErrorResponse } },
    },
  },
});

registry.registerPath({
  method: "post",
  path: "/api/v1/auth/logout",
  tags: ["Auth"],
  summary: "Revoke refresh token",
  security,
  request: {
    body: {
      content: {
        "application/json": {
          schema: RefreshTokenSchema.openapi("LogoutRequest"),
        },
      },
    },
  },
  responses: {
    200: {
      description: "Logged out",
      content: {
        "application/json": { schema: ok("LogoutResponse", z.object({})) },
      },
    },
  },
});

// Wallet Endpoints

registry.registerPath({
  method: "get",
  path: "/api/v1/wallets/balance",
  tags: ["Wallets"],
  summary: "Get wallet balance",
  security,
  responses: {
    200: {
      description: "Balance retrieved",
      content: {
        "application/json": {
          schema: ok(
            "BalanceResponse",
            WalletSchema.pick({ balance: true }).openapi("Balance"),
          ),
        },
      },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/v1/wallets/transactions",
  tags: ["Wallets"],
  summary: "Paginated transaction history",
  security,
  request: {
    query: z.object({
      limit: z.coerce
        .number()
        .default(20)
        .openapi({ description: "Max records to return" }),
      offset: z.coerce
        .number()
        .default(0)
        .openapi({ description: "Pagination offset" }),
    }),
  },
  responses: {
    200: {
      description: "Transactions retrieved",
      content: {
        "application/json": {
          schema: ok(
            "TransactionsResponse",
            z.array(TransactionSchema.openapi("Transaction")),
          ),
        },
      },
    },
  },
});

registry.registerPath({
  method: "post",
  path: "/api/v1/wallets/fund",
  tags: ["Wallets"],
  summary: "Credit wallet",
  security,
  request: {
    body: {
      content: {
        "application/json": { schema: FundWalletSchema.openapi("FundRequest") },
      },
    },
  },
  responses: {
    201: {
      description: "Wallet funded",
      content: {
        "application/json": { schema: ok("FundResponse", TransactionSchema) },
      },
    },
    422: {
      description: "Wallet inactive or validation error",
      content: { "application/json": { schema: ErrorResponse } },
    },
  },
});

registry.registerPath({
  method: "post",
  path: "/api/v1/wallets/transfer",
  tags: ["Wallets"],
  summary: "Transfer funds to another user by email",
  security,
  request: {
    body: {
      content: {
        "application/json": {
          schema: TransferSchema.openapi("TransferRequest"),
        },
      },
    },
  },
  responses: {
    201: {
      description: "Transfer successful",
      content: {
        "application/json": {
          schema: ok("TransferResponse", TransactionSchema),
        },
      },
    },
    400: {
      description: "Self-transfer",
      content: { "application/json": { schema: ErrorResponse } },
    },
    404: {
      description: "Recipient not found",
      content: { "application/json": { schema: ErrorResponse } },
    },
    422: {
      description: "Insufficient balance",
      content: { "application/json": { schema: ErrorResponse } },
    },
  },
});

registry.registerPath({
  method: "post",
  path: "/api/v1/wallets/withdraw",
  tags: ["Wallets"],
  summary: "Debit wallet",
  security,
  request: {
    body: {
      content: {
        "application/json": {
          schema: WithdrawSchema.openapi("WithdrawRequest"),
        },
      },
    },
  },
  responses: {
    201: {
      description: "Withdrawal successful",
      content: {
        "application/json": {
          schema: ok("WithdrawResponse", TransactionSchema),
        },
      },
    },
    422: {
      description: "Insufficient balance",
      content: { "application/json": { schema: ErrorResponse } },
    },
  },
});

export const openApiSpec = new OpenApiGeneratorV3(
  registry.definitions,
).generateDocument({
  openapi: "3.0.0",
  info: {
    title: "Demo Credit API",
    version: "1.0.0",
    description: "MVP wallet service for fund, transfer, withdraw",
  },
  servers: [{ url: "http://localhost:3000", description: "Local" }],
});
