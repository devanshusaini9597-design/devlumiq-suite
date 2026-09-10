
/**
 * Client
**/

import * as runtime from './runtime/library.js';
import $Types = runtime.Types // general types
import $Public = runtime.Types.Public
import $Utils = runtime.Types.Utils
import $Extensions = runtime.Types.Extensions
import $Result = runtime.Types.Result

export type PrismaPromise<T> = $Public.PrismaPromise<T>


/**
 * Model BlogPost
 * 
 */
export type BlogPost = $Result.DefaultSelection<Prisma.$BlogPostPayload>
/**
 * Model AdminSession
 * 
 */
export type AdminSession = $Result.DefaultSelection<Prisma.$AdminSessionPayload>
/**
 * Model PlatformTenant
 * 
 */
export type PlatformTenant = $Result.DefaultSelection<Prisma.$PlatformTenantPayload>
/**
 * Model PlatformIntegrationConnection
 * 
 */
export type PlatformIntegrationConnection = $Result.DefaultSelection<Prisma.$PlatformIntegrationConnectionPayload>
/**
 * Model PlatformSsoConfig
 * 
 */
export type PlatformSsoConfig = $Result.DefaultSelection<Prisma.$PlatformSsoConfigPayload>
/**
 * Model PlatformDataResidency
 * 
 */
export type PlatformDataResidency = $Result.DefaultSelection<Prisma.$PlatformDataResidencyPayload>
/**
 * Model PlatformUser
 * 
 */
export type PlatformUser = $Result.DefaultSelection<Prisma.$PlatformUserPayload>
/**
 * Model PlatformUserSession
 * Device / browser sessions for platform portal users (revoke + inventory).
 */
export type PlatformUserSession = $Result.DefaultSelection<Prisma.$PlatformUserSessionPayload>
/**
 * Model PlatformIpAllowlist
 * Optional IP / CIDR allowlist for a workspace. Empty = allow all.
 */
export type PlatformIpAllowlist = $Result.DefaultSelection<Prisma.$PlatformIpAllowlistPayload>
/**
 * Model PlatformAuditLog
 * 
 */
export type PlatformAuditLog = $Result.DefaultSelection<Prisma.$PlatformAuditLogPayload>
/**
 * Model VendorLicense
 * 
 */
export type VendorLicense = $Result.DefaultSelection<Prisma.$VendorLicensePayload>
/**
 * Model VendorInstall
 * 
 */
export type VendorInstall = $Result.DefaultSelection<Prisma.$VendorInstallPayload>

/**
 * ##  Prisma Client ʲˢ
 *
 * Type-safe database client for TypeScript & Node.js
 * @example
 * ```
 * const prisma = new PrismaClient()
 * // Fetch zero or more BlogPosts
 * const blogPosts = await prisma.blogPost.findMany()
 * ```
 *
 *
 * Read more in our [docs](https://www.prisma.io/docs/reference/tools-and-interfaces/prisma-client).
 */
export class PrismaClient<
  ClientOptions extends Prisma.PrismaClientOptions = Prisma.PrismaClientOptions,
  const U = 'log' extends keyof ClientOptions ? ClientOptions['log'] extends Array<Prisma.LogLevel | Prisma.LogDefinition> ? Prisma.GetEvents<ClientOptions['log']> : never : never,
  ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs
> {
  [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['other'] }

    /**
   * ##  Prisma Client ʲˢ
   *
   * Type-safe database client for TypeScript & Node.js
   * @example
   * ```
   * const prisma = new PrismaClient()
   * // Fetch zero or more BlogPosts
   * const blogPosts = await prisma.blogPost.findMany()
   * ```
   *
   *
   * Read more in our [docs](https://www.prisma.io/docs/reference/tools-and-interfaces/prisma-client).
   */

  constructor(optionsArg ?: Prisma.Subset<ClientOptions, Prisma.PrismaClientOptions>);
  $on<V extends U>(eventType: V, callback: (event: V extends 'query' ? Prisma.QueryEvent : Prisma.LogEvent) => void): PrismaClient;

  /**
   * Connect with the database
   */
  $connect(): $Utils.JsPromise<void>;

  /**
   * Disconnect from the database
   */
  $disconnect(): $Utils.JsPromise<void>;

/**
   * Executes a prepared raw query and returns the number of affected rows.
   * @example
   * ```
   * const result = await prisma.$executeRaw`UPDATE User SET cool = ${true} WHERE email = ${'user@email.com'};`
   * ```
   *
   * Read more in our [docs](https://www.prisma.io/docs/reference/tools-and-interfaces/prisma-client/raw-database-access).
   */
  $executeRaw<T = unknown>(query: TemplateStringsArray | Prisma.Sql, ...values: any[]): Prisma.PrismaPromise<number>;

  /**
   * Executes a raw query and returns the number of affected rows.
   * Susceptible to SQL injections, see documentation.
   * @example
   * ```
   * const result = await prisma.$executeRawUnsafe('UPDATE User SET cool = $1 WHERE email = $2 ;', true, 'user@email.com')
   * ```
   *
   * Read more in our [docs](https://www.prisma.io/docs/reference/tools-and-interfaces/prisma-client/raw-database-access).
   */
  $executeRawUnsafe<T = unknown>(query: string, ...values: any[]): Prisma.PrismaPromise<number>;

  /**
   * Performs a prepared raw query and returns the `SELECT` data.
   * @example
   * ```
   * const result = await prisma.$queryRaw`SELECT * FROM User WHERE id = ${1} OR email = ${'user@email.com'};`
   * ```
   *
   * Read more in our [docs](https://www.prisma.io/docs/reference/tools-and-interfaces/prisma-client/raw-database-access).
   */
  $queryRaw<T = unknown>(query: TemplateStringsArray | Prisma.Sql, ...values: any[]): Prisma.PrismaPromise<T>;

  /**
   * Performs a raw query and returns the `SELECT` data.
   * Susceptible to SQL injections, see documentation.
   * @example
   * ```
   * const result = await prisma.$queryRawUnsafe('SELECT * FROM User WHERE id = $1 OR email = $2;', 1, 'user@email.com')
   * ```
   *
   * Read more in our [docs](https://www.prisma.io/docs/reference/tools-and-interfaces/prisma-client/raw-database-access).
   */
  $queryRawUnsafe<T = unknown>(query: string, ...values: any[]): Prisma.PrismaPromise<T>;


  /**
   * Allows the running of a sequence of read/write operations that are guaranteed to either succeed or fail as a whole.
   * @example
   * ```
   * const [george, bob, alice] = await prisma.$transaction([
   *   prisma.user.create({ data: { name: 'George' } }),
   *   prisma.user.create({ data: { name: 'Bob' } }),
   *   prisma.user.create({ data: { name: 'Alice' } }),
   * ])
   * ```
   * 
   * Read more in our [docs](https://www.prisma.io/docs/concepts/components/prisma-client/transactions).
   */
  $transaction<P extends Prisma.PrismaPromise<any>[]>(arg: [...P], options?: { isolationLevel?: Prisma.TransactionIsolationLevel }): $Utils.JsPromise<runtime.Types.Utils.UnwrapTuple<P>>

  $transaction<R>(fn: (prisma: Omit<PrismaClient, runtime.ITXClientDenyList>) => $Utils.JsPromise<R>, options?: { maxWait?: number, timeout?: number, isolationLevel?: Prisma.TransactionIsolationLevel }): $Utils.JsPromise<R>


  $extends: $Extensions.ExtendsHook<"extends", Prisma.TypeMapCb<ClientOptions>, ExtArgs, $Utils.Call<Prisma.TypeMapCb<ClientOptions>, {
    extArgs: ExtArgs
  }>>

      /**
   * `prisma.blogPost`: Exposes CRUD operations for the **BlogPost** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more BlogPosts
    * const blogPosts = await prisma.blogPost.findMany()
    * ```
    */
  get blogPost(): Prisma.BlogPostDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.adminSession`: Exposes CRUD operations for the **AdminSession** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more AdminSessions
    * const adminSessions = await prisma.adminSession.findMany()
    * ```
    */
  get adminSession(): Prisma.AdminSessionDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.platformTenant`: Exposes CRUD operations for the **PlatformTenant** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more PlatformTenants
    * const platformTenants = await prisma.platformTenant.findMany()
    * ```
    */
  get platformTenant(): Prisma.PlatformTenantDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.platformIntegrationConnection`: Exposes CRUD operations for the **PlatformIntegrationConnection** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more PlatformIntegrationConnections
    * const platformIntegrationConnections = await prisma.platformIntegrationConnection.findMany()
    * ```
    */
  get platformIntegrationConnection(): Prisma.PlatformIntegrationConnectionDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.platformSsoConfig`: Exposes CRUD operations for the **PlatformSsoConfig** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more PlatformSsoConfigs
    * const platformSsoConfigs = await prisma.platformSsoConfig.findMany()
    * ```
    */
  get platformSsoConfig(): Prisma.PlatformSsoConfigDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.platformDataResidency`: Exposes CRUD operations for the **PlatformDataResidency** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more PlatformDataResidencies
    * const platformDataResidencies = await prisma.platformDataResidency.findMany()
    * ```
    */
  get platformDataResidency(): Prisma.PlatformDataResidencyDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.platformUser`: Exposes CRUD operations for the **PlatformUser** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more PlatformUsers
    * const platformUsers = await prisma.platformUser.findMany()
    * ```
    */
  get platformUser(): Prisma.PlatformUserDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.platformUserSession`: Exposes CRUD operations for the **PlatformUserSession** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more PlatformUserSessions
    * const platformUserSessions = await prisma.platformUserSession.findMany()
    * ```
    */
  get platformUserSession(): Prisma.PlatformUserSessionDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.platformIpAllowlist`: Exposes CRUD operations for the **PlatformIpAllowlist** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more PlatformIpAllowlists
    * const platformIpAllowlists = await prisma.platformIpAllowlist.findMany()
    * ```
    */
  get platformIpAllowlist(): Prisma.PlatformIpAllowlistDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.platformAuditLog`: Exposes CRUD operations for the **PlatformAuditLog** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more PlatformAuditLogs
    * const platformAuditLogs = await prisma.platformAuditLog.findMany()
    * ```
    */
  get platformAuditLog(): Prisma.PlatformAuditLogDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.vendorLicense`: Exposes CRUD operations for the **VendorLicense** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more VendorLicenses
    * const vendorLicenses = await prisma.vendorLicense.findMany()
    * ```
    */
  get vendorLicense(): Prisma.VendorLicenseDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.vendorInstall`: Exposes CRUD operations for the **VendorInstall** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more VendorInstalls
    * const vendorInstalls = await prisma.vendorInstall.findMany()
    * ```
    */
  get vendorInstall(): Prisma.VendorInstallDelegate<ExtArgs, ClientOptions>;
}

export namespace Prisma {
  export import DMMF = runtime.DMMF

  export type PrismaPromise<T> = $Public.PrismaPromise<T>

  /**
   * Validator
   */
  export import validator = runtime.Public.validator

  /**
   * Prisma Errors
   */
  export import PrismaClientKnownRequestError = runtime.PrismaClientKnownRequestError
  export import PrismaClientUnknownRequestError = runtime.PrismaClientUnknownRequestError
  export import PrismaClientRustPanicError = runtime.PrismaClientRustPanicError
  export import PrismaClientInitializationError = runtime.PrismaClientInitializationError
  export import PrismaClientValidationError = runtime.PrismaClientValidationError

  /**
   * Re-export of sql-template-tag
   */
  export import sql = runtime.sqltag
  export import empty = runtime.empty
  export import join = runtime.join
  export import raw = runtime.raw
  export import Sql = runtime.Sql



  /**
   * Decimal.js
   */
  export import Decimal = runtime.Decimal

  export type DecimalJsLike = runtime.DecimalJsLike

  /**
   * Metrics
   */
  export type Metrics = runtime.Metrics
  export type Metric<T> = runtime.Metric<T>
  export type MetricHistogram = runtime.MetricHistogram
  export type MetricHistogramBucket = runtime.MetricHistogramBucket

  /**
  * Extensions
  */
  export import Extension = $Extensions.UserArgs
  export import getExtensionContext = runtime.Extensions.getExtensionContext
  export import Args = $Public.Args
  export import Payload = $Public.Payload
  export import Result = $Public.Result
  export import Exact = $Public.Exact

  /**
   * Prisma Client JS version: 6.19.3
   * Query Engine version: c2990dca591cba766e3b7ef5d9e8a84796e47ab7
   */
  export type PrismaVersion = {
    client: string
  }

  export const prismaVersion: PrismaVersion

  /**
   * Utility Types
   */


  export import Bytes = runtime.Bytes
  export import JsonObject = runtime.JsonObject
  export import JsonArray = runtime.JsonArray
  export import JsonValue = runtime.JsonValue
  export import InputJsonObject = runtime.InputJsonObject
  export import InputJsonArray = runtime.InputJsonArray
  export import InputJsonValue = runtime.InputJsonValue

  /**
   * Types of the values used to represent different kinds of `null` values when working with JSON fields.
   *
   * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
   */
  namespace NullTypes {
    /**
    * Type of `Prisma.DbNull`.
    *
    * You cannot use other instances of this class. Please use the `Prisma.DbNull` value.
    *
    * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
    */
    class DbNull {
      private DbNull: never
      private constructor()
    }

    /**
    * Type of `Prisma.JsonNull`.
    *
    * You cannot use other instances of this class. Please use the `Prisma.JsonNull` value.
    *
    * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
    */
    class JsonNull {
      private JsonNull: never
      private constructor()
    }

    /**
    * Type of `Prisma.AnyNull`.
    *
    * You cannot use other instances of this class. Please use the `Prisma.AnyNull` value.
    *
    * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
    */
    class AnyNull {
      private AnyNull: never
      private constructor()
    }
  }

  /**
   * Helper for filtering JSON entries that have `null` on the database (empty on the db)
   *
   * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
   */
  export const DbNull: NullTypes.DbNull

  /**
   * Helper for filtering JSON entries that have JSON `null` values (not empty on the db)
   *
   * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
   */
  export const JsonNull: NullTypes.JsonNull

  /**
   * Helper for filtering JSON entries that are `Prisma.DbNull` or `Prisma.JsonNull`
   *
   * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
   */
  export const AnyNull: NullTypes.AnyNull

  type SelectAndInclude = {
    select: any
    include: any
  }

  type SelectAndOmit = {
    select: any
    omit: any
  }

  /**
   * Get the type of the value, that the Promise holds.
   */
  export type PromiseType<T extends PromiseLike<any>> = T extends PromiseLike<infer U> ? U : T;

  /**
   * Get the return type of a function which returns a Promise.
   */
  export type PromiseReturnType<T extends (...args: any) => $Utils.JsPromise<any>> = PromiseType<ReturnType<T>>

  /**
   * From T, pick a set of properties whose keys are in the union K
   */
  type Prisma__Pick<T, K extends keyof T> = {
      [P in K]: T[P];
  };


  export type Enumerable<T> = T | Array<T>;

  export type RequiredKeys<T> = {
    [K in keyof T]-?: {} extends Prisma__Pick<T, K> ? never : K
  }[keyof T]

  export type TruthyKeys<T> = keyof {
    [K in keyof T as T[K] extends false | undefined | null ? never : K]: K
  }

  export type TrueKeys<T> = TruthyKeys<Prisma__Pick<T, RequiredKeys<T>>>

  /**
   * Subset
   * @desc From `T` pick properties that exist in `U`. Simple version of Intersection
   */
  export type Subset<T, U> = {
    [key in keyof T]: key extends keyof U ? T[key] : never;
  };

  /**
   * SelectSubset
   * @desc From `T` pick properties that exist in `U`. Simple version of Intersection.
   * Additionally, it validates, if both select and include are present. If the case, it errors.
   */
  export type SelectSubset<T, U> = {
    [key in keyof T]: key extends keyof U ? T[key] : never
  } &
    (T extends SelectAndInclude
      ? 'Please either choose `select` or `include`.'
      : T extends SelectAndOmit
        ? 'Please either choose `select` or `omit`.'
        : {})

  /**
   * Subset + Intersection
   * @desc From `T` pick properties that exist in `U` and intersect `K`
   */
  export type SubsetIntersection<T, U, K> = {
    [key in keyof T]: key extends keyof U ? T[key] : never
  } &
    K

  type Without<T, U> = { [P in Exclude<keyof T, keyof U>]?: never };

  /**
   * XOR is needed to have a real mutually exclusive union type
   * https://stackoverflow.com/questions/42123407/does-typescript-support-mutually-exclusive-types
   */
  type XOR<T, U> =
    T extends object ?
    U extends object ?
      (Without<T, U> & U) | (Without<U, T> & T)
    : U : T


  /**
   * Is T a Record?
   */
  type IsObject<T extends any> = T extends Array<any>
  ? False
  : T extends Date
  ? False
  : T extends Uint8Array
  ? False
  : T extends BigInt
  ? False
  : T extends object
  ? True
  : False


  /**
   * If it's T[], return T
   */
  export type UnEnumerate<T extends unknown> = T extends Array<infer U> ? U : T

  /**
   * From ts-toolbelt
   */

  type __Either<O extends object, K extends Key> = Omit<O, K> &
    {
      // Merge all but K
      [P in K]: Prisma__Pick<O, P & keyof O> // With K possibilities
    }[K]

  type EitherStrict<O extends object, K extends Key> = Strict<__Either<O, K>>

  type EitherLoose<O extends object, K extends Key> = ComputeRaw<__Either<O, K>>

  type _Either<
    O extends object,
    K extends Key,
    strict extends Boolean
  > = {
    1: EitherStrict<O, K>
    0: EitherLoose<O, K>
  }[strict]

  type Either<
    O extends object,
    K extends Key,
    strict extends Boolean = 1
  > = O extends unknown ? _Either<O, K, strict> : never

  export type Union = any

  type PatchUndefined<O extends object, O1 extends object> = {
    [K in keyof O]: O[K] extends undefined ? At<O1, K> : O[K]
  } & {}

  /** Helper Types for "Merge" **/
  export type IntersectOf<U extends Union> = (
    U extends unknown ? (k: U) => void : never
  ) extends (k: infer I) => void
    ? I
    : never

  export type Overwrite<O extends object, O1 extends object> = {
      [K in keyof O]: K extends keyof O1 ? O1[K] : O[K];
  } & {};

  type _Merge<U extends object> = IntersectOf<Overwrite<U, {
      [K in keyof U]-?: At<U, K>;
  }>>;

  type Key = string | number | symbol;
  type AtBasic<O extends object, K extends Key> = K extends keyof O ? O[K] : never;
  type AtStrict<O extends object, K extends Key> = O[K & keyof O];
  type AtLoose<O extends object, K extends Key> = O extends unknown ? AtStrict<O, K> : never;
  export type At<O extends object, K extends Key, strict extends Boolean = 1> = {
      1: AtStrict<O, K>;
      0: AtLoose<O, K>;
  }[strict];

  export type ComputeRaw<A extends any> = A extends Function ? A : {
    [K in keyof A]: A[K];
  } & {};

  export type OptionalFlat<O> = {
    [K in keyof O]?: O[K];
  } & {};

  type _Record<K extends keyof any, T> = {
    [P in K]: T;
  };

  // cause typescript not to expand types and preserve names
  type NoExpand<T> = T extends unknown ? T : never;

  // this type assumes the passed object is entirely optional
  type AtLeast<O extends object, K extends string> = NoExpand<
    O extends unknown
    ? | (K extends keyof O ? { [P in K]: O[P] } & O : O)
      | {[P in keyof O as P extends K ? P : never]-?: O[P]} & O
    : never>;

  type _Strict<U, _U = U> = U extends unknown ? U & OptionalFlat<_Record<Exclude<Keys<_U>, keyof U>, never>> : never;

  export type Strict<U extends object> = ComputeRaw<_Strict<U>>;
  /** End Helper Types for "Merge" **/

  export type Merge<U extends object> = ComputeRaw<_Merge<Strict<U>>>;

  /**
  A [[Boolean]]
  */
  export type Boolean = True | False

  // /**
  // 1
  // */
  export type True = 1

  /**
  0
  */
  export type False = 0

  export type Not<B extends Boolean> = {
    0: 1
    1: 0
  }[B]

  export type Extends<A1 extends any, A2 extends any> = [A1] extends [never]
    ? 0 // anything `never` is false
    : A1 extends A2
    ? 1
    : 0

  export type Has<U extends Union, U1 extends Union> = Not<
    Extends<Exclude<U1, U>, U1>
  >

  export type Or<B1 extends Boolean, B2 extends Boolean> = {
    0: {
      0: 0
      1: 1
    }
    1: {
      0: 1
      1: 1
    }
  }[B1][B2]

  export type Keys<U extends Union> = U extends unknown ? keyof U : never

  type Cast<A, B> = A extends B ? A : B;

  export const type: unique symbol;



  /**
   * Used by group by
   */

  export type GetScalarType<T, O> = O extends object ? {
    [P in keyof T]: P extends keyof O
      ? O[P]
      : never
  } : never

  type FieldPaths<
    T,
    U = Omit<T, '_avg' | '_sum' | '_count' | '_min' | '_max'>
  > = IsObject<T> extends True ? U : T

  type GetHavingFields<T> = {
    [K in keyof T]: Or<
      Or<Extends<'OR', K>, Extends<'AND', K>>,
      Extends<'NOT', K>
    > extends True
      ? // infer is only needed to not hit TS limit
        // based on the brilliant idea of Pierre-Antoine Mills
        // https://github.com/microsoft/TypeScript/issues/30188#issuecomment-478938437
        T[K] extends infer TK
        ? GetHavingFields<UnEnumerate<TK> extends object ? Merge<UnEnumerate<TK>> : never>
        : never
      : {} extends FieldPaths<T[K]>
      ? never
      : K
  }[keyof T]

  /**
   * Convert tuple to union
   */
  type _TupleToUnion<T> = T extends (infer E)[] ? E : never
  type TupleToUnion<K extends readonly any[]> = _TupleToUnion<K>
  type MaybeTupleToUnion<T> = T extends any[] ? TupleToUnion<T> : T

  /**
   * Like `Pick`, but additionally can also accept an array of keys
   */
  type PickEnumerable<T, K extends Enumerable<keyof T> | keyof T> = Prisma__Pick<T, MaybeTupleToUnion<K>>

  /**
   * Exclude all keys with underscores
   */
  type ExcludeUnderscoreKeys<T extends string> = T extends `_${string}` ? never : T


  export type FieldRef<Model, FieldType> = runtime.FieldRef<Model, FieldType>

  type FieldRefInputType<Model, FieldType> = Model extends never ? never : FieldRef<Model, FieldType>


  export const ModelName: {
    BlogPost: 'BlogPost',
    AdminSession: 'AdminSession',
    PlatformTenant: 'PlatformTenant',
    PlatformIntegrationConnection: 'PlatformIntegrationConnection',
    PlatformSsoConfig: 'PlatformSsoConfig',
    PlatformDataResidency: 'PlatformDataResidency',
    PlatformUser: 'PlatformUser',
    PlatformUserSession: 'PlatformUserSession',
    PlatformIpAllowlist: 'PlatformIpAllowlist',
    PlatformAuditLog: 'PlatformAuditLog',
    VendorLicense: 'VendorLicense',
    VendorInstall: 'VendorInstall'
  };

  export type ModelName = (typeof ModelName)[keyof typeof ModelName]


  export type Datasources = {
    db?: Datasource
  }

  interface TypeMapCb<ClientOptions = {}> extends $Utils.Fn<{extArgs: $Extensions.InternalArgs }, $Utils.Record<string, any>> {
    returns: Prisma.TypeMap<this['params']['extArgs'], ClientOptions extends { omit: infer OmitOptions } ? OmitOptions : {}>
  }

  export type TypeMap<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> = {
    globalOmitOptions: {
      omit: GlobalOmitOptions
    }
    meta: {
      modelProps: "blogPost" | "adminSession" | "platformTenant" | "platformIntegrationConnection" | "platformSsoConfig" | "platformDataResidency" | "platformUser" | "platformUserSession" | "platformIpAllowlist" | "platformAuditLog" | "vendorLicense" | "vendorInstall"
      txIsolationLevel: Prisma.TransactionIsolationLevel
    }
    model: {
      BlogPost: {
        payload: Prisma.$BlogPostPayload<ExtArgs>
        fields: Prisma.BlogPostFieldRefs
        operations: {
          findUnique: {
            args: Prisma.BlogPostFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$BlogPostPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.BlogPostFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$BlogPostPayload>
          }
          findFirst: {
            args: Prisma.BlogPostFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$BlogPostPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.BlogPostFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$BlogPostPayload>
          }
          findMany: {
            args: Prisma.BlogPostFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$BlogPostPayload>[]
          }
          create: {
            args: Prisma.BlogPostCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$BlogPostPayload>
          }
          createMany: {
            args: Prisma.BlogPostCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.BlogPostCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$BlogPostPayload>[]
          }
          delete: {
            args: Prisma.BlogPostDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$BlogPostPayload>
          }
          update: {
            args: Prisma.BlogPostUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$BlogPostPayload>
          }
          deleteMany: {
            args: Prisma.BlogPostDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.BlogPostUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.BlogPostUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$BlogPostPayload>[]
          }
          upsert: {
            args: Prisma.BlogPostUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$BlogPostPayload>
          }
          aggregate: {
            args: Prisma.BlogPostAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateBlogPost>
          }
          groupBy: {
            args: Prisma.BlogPostGroupByArgs<ExtArgs>
            result: $Utils.Optional<BlogPostGroupByOutputType>[]
          }
          count: {
            args: Prisma.BlogPostCountArgs<ExtArgs>
            result: $Utils.Optional<BlogPostCountAggregateOutputType> | number
          }
        }
      }
      AdminSession: {
        payload: Prisma.$AdminSessionPayload<ExtArgs>
        fields: Prisma.AdminSessionFieldRefs
        operations: {
          findUnique: {
            args: Prisma.AdminSessionFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AdminSessionPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.AdminSessionFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AdminSessionPayload>
          }
          findFirst: {
            args: Prisma.AdminSessionFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AdminSessionPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.AdminSessionFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AdminSessionPayload>
          }
          findMany: {
            args: Prisma.AdminSessionFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AdminSessionPayload>[]
          }
          create: {
            args: Prisma.AdminSessionCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AdminSessionPayload>
          }
          createMany: {
            args: Prisma.AdminSessionCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.AdminSessionCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AdminSessionPayload>[]
          }
          delete: {
            args: Prisma.AdminSessionDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AdminSessionPayload>
          }
          update: {
            args: Prisma.AdminSessionUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AdminSessionPayload>
          }
          deleteMany: {
            args: Prisma.AdminSessionDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.AdminSessionUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.AdminSessionUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AdminSessionPayload>[]
          }
          upsert: {
            args: Prisma.AdminSessionUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AdminSessionPayload>
          }
          aggregate: {
            args: Prisma.AdminSessionAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateAdminSession>
          }
          groupBy: {
            args: Prisma.AdminSessionGroupByArgs<ExtArgs>
            result: $Utils.Optional<AdminSessionGroupByOutputType>[]
          }
          count: {
            args: Prisma.AdminSessionCountArgs<ExtArgs>
            result: $Utils.Optional<AdminSessionCountAggregateOutputType> | number
          }
        }
      }
      PlatformTenant: {
        payload: Prisma.$PlatformTenantPayload<ExtArgs>
        fields: Prisma.PlatformTenantFieldRefs
        operations: {
          findUnique: {
            args: Prisma.PlatformTenantFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformTenantPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.PlatformTenantFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformTenantPayload>
          }
          findFirst: {
            args: Prisma.PlatformTenantFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformTenantPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.PlatformTenantFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformTenantPayload>
          }
          findMany: {
            args: Prisma.PlatformTenantFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformTenantPayload>[]
          }
          create: {
            args: Prisma.PlatformTenantCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformTenantPayload>
          }
          createMany: {
            args: Prisma.PlatformTenantCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.PlatformTenantCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformTenantPayload>[]
          }
          delete: {
            args: Prisma.PlatformTenantDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformTenantPayload>
          }
          update: {
            args: Prisma.PlatformTenantUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformTenantPayload>
          }
          deleteMany: {
            args: Prisma.PlatformTenantDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.PlatformTenantUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.PlatformTenantUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformTenantPayload>[]
          }
          upsert: {
            args: Prisma.PlatformTenantUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformTenantPayload>
          }
          aggregate: {
            args: Prisma.PlatformTenantAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregatePlatformTenant>
          }
          groupBy: {
            args: Prisma.PlatformTenantGroupByArgs<ExtArgs>
            result: $Utils.Optional<PlatformTenantGroupByOutputType>[]
          }
          count: {
            args: Prisma.PlatformTenantCountArgs<ExtArgs>
            result: $Utils.Optional<PlatformTenantCountAggregateOutputType> | number
          }
        }
      }
      PlatformIntegrationConnection: {
        payload: Prisma.$PlatformIntegrationConnectionPayload<ExtArgs>
        fields: Prisma.PlatformIntegrationConnectionFieldRefs
        operations: {
          findUnique: {
            args: Prisma.PlatformIntegrationConnectionFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformIntegrationConnectionPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.PlatformIntegrationConnectionFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformIntegrationConnectionPayload>
          }
          findFirst: {
            args: Prisma.PlatformIntegrationConnectionFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformIntegrationConnectionPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.PlatformIntegrationConnectionFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformIntegrationConnectionPayload>
          }
          findMany: {
            args: Prisma.PlatformIntegrationConnectionFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformIntegrationConnectionPayload>[]
          }
          create: {
            args: Prisma.PlatformIntegrationConnectionCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformIntegrationConnectionPayload>
          }
          createMany: {
            args: Prisma.PlatformIntegrationConnectionCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.PlatformIntegrationConnectionCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformIntegrationConnectionPayload>[]
          }
          delete: {
            args: Prisma.PlatformIntegrationConnectionDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformIntegrationConnectionPayload>
          }
          update: {
            args: Prisma.PlatformIntegrationConnectionUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformIntegrationConnectionPayload>
          }
          deleteMany: {
            args: Prisma.PlatformIntegrationConnectionDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.PlatformIntegrationConnectionUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.PlatformIntegrationConnectionUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformIntegrationConnectionPayload>[]
          }
          upsert: {
            args: Prisma.PlatformIntegrationConnectionUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformIntegrationConnectionPayload>
          }
          aggregate: {
            args: Prisma.PlatformIntegrationConnectionAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregatePlatformIntegrationConnection>
          }
          groupBy: {
            args: Prisma.PlatformIntegrationConnectionGroupByArgs<ExtArgs>
            result: $Utils.Optional<PlatformIntegrationConnectionGroupByOutputType>[]
          }
          count: {
            args: Prisma.PlatformIntegrationConnectionCountArgs<ExtArgs>
            result: $Utils.Optional<PlatformIntegrationConnectionCountAggregateOutputType> | number
          }
        }
      }
      PlatformSsoConfig: {
        payload: Prisma.$PlatformSsoConfigPayload<ExtArgs>
        fields: Prisma.PlatformSsoConfigFieldRefs
        operations: {
          findUnique: {
            args: Prisma.PlatformSsoConfigFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformSsoConfigPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.PlatformSsoConfigFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformSsoConfigPayload>
          }
          findFirst: {
            args: Prisma.PlatformSsoConfigFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformSsoConfigPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.PlatformSsoConfigFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformSsoConfigPayload>
          }
          findMany: {
            args: Prisma.PlatformSsoConfigFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformSsoConfigPayload>[]
          }
          create: {
            args: Prisma.PlatformSsoConfigCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformSsoConfigPayload>
          }
          createMany: {
            args: Prisma.PlatformSsoConfigCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.PlatformSsoConfigCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformSsoConfigPayload>[]
          }
          delete: {
            args: Prisma.PlatformSsoConfigDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformSsoConfigPayload>
          }
          update: {
            args: Prisma.PlatformSsoConfigUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformSsoConfigPayload>
          }
          deleteMany: {
            args: Prisma.PlatformSsoConfigDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.PlatformSsoConfigUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.PlatformSsoConfigUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformSsoConfigPayload>[]
          }
          upsert: {
            args: Prisma.PlatformSsoConfigUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformSsoConfigPayload>
          }
          aggregate: {
            args: Prisma.PlatformSsoConfigAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregatePlatformSsoConfig>
          }
          groupBy: {
            args: Prisma.PlatformSsoConfigGroupByArgs<ExtArgs>
            result: $Utils.Optional<PlatformSsoConfigGroupByOutputType>[]
          }
          count: {
            args: Prisma.PlatformSsoConfigCountArgs<ExtArgs>
            result: $Utils.Optional<PlatformSsoConfigCountAggregateOutputType> | number
          }
        }
      }
      PlatformDataResidency: {
        payload: Prisma.$PlatformDataResidencyPayload<ExtArgs>
        fields: Prisma.PlatformDataResidencyFieldRefs
        operations: {
          findUnique: {
            args: Prisma.PlatformDataResidencyFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformDataResidencyPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.PlatformDataResidencyFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformDataResidencyPayload>
          }
          findFirst: {
            args: Prisma.PlatformDataResidencyFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformDataResidencyPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.PlatformDataResidencyFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformDataResidencyPayload>
          }
          findMany: {
            args: Prisma.PlatformDataResidencyFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformDataResidencyPayload>[]
          }
          create: {
            args: Prisma.PlatformDataResidencyCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformDataResidencyPayload>
          }
          createMany: {
            args: Prisma.PlatformDataResidencyCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.PlatformDataResidencyCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformDataResidencyPayload>[]
          }
          delete: {
            args: Prisma.PlatformDataResidencyDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformDataResidencyPayload>
          }
          update: {
            args: Prisma.PlatformDataResidencyUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformDataResidencyPayload>
          }
          deleteMany: {
            args: Prisma.PlatformDataResidencyDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.PlatformDataResidencyUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.PlatformDataResidencyUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformDataResidencyPayload>[]
          }
          upsert: {
            args: Prisma.PlatformDataResidencyUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformDataResidencyPayload>
          }
          aggregate: {
            args: Prisma.PlatformDataResidencyAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregatePlatformDataResidency>
          }
          groupBy: {
            args: Prisma.PlatformDataResidencyGroupByArgs<ExtArgs>
            result: $Utils.Optional<PlatformDataResidencyGroupByOutputType>[]
          }
          count: {
            args: Prisma.PlatformDataResidencyCountArgs<ExtArgs>
            result: $Utils.Optional<PlatformDataResidencyCountAggregateOutputType> | number
          }
        }
      }
      PlatformUser: {
        payload: Prisma.$PlatformUserPayload<ExtArgs>
        fields: Prisma.PlatformUserFieldRefs
        operations: {
          findUnique: {
            args: Prisma.PlatformUserFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformUserPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.PlatformUserFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformUserPayload>
          }
          findFirst: {
            args: Prisma.PlatformUserFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformUserPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.PlatformUserFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformUserPayload>
          }
          findMany: {
            args: Prisma.PlatformUserFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformUserPayload>[]
          }
          create: {
            args: Prisma.PlatformUserCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformUserPayload>
          }
          createMany: {
            args: Prisma.PlatformUserCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.PlatformUserCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformUserPayload>[]
          }
          delete: {
            args: Prisma.PlatformUserDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformUserPayload>
          }
          update: {
            args: Prisma.PlatformUserUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformUserPayload>
          }
          deleteMany: {
            args: Prisma.PlatformUserDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.PlatformUserUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.PlatformUserUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformUserPayload>[]
          }
          upsert: {
            args: Prisma.PlatformUserUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformUserPayload>
          }
          aggregate: {
            args: Prisma.PlatformUserAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregatePlatformUser>
          }
          groupBy: {
            args: Prisma.PlatformUserGroupByArgs<ExtArgs>
            result: $Utils.Optional<PlatformUserGroupByOutputType>[]
          }
          count: {
            args: Prisma.PlatformUserCountArgs<ExtArgs>
            result: $Utils.Optional<PlatformUserCountAggregateOutputType> | number
          }
        }
      }
      PlatformUserSession: {
        payload: Prisma.$PlatformUserSessionPayload<ExtArgs>
        fields: Prisma.PlatformUserSessionFieldRefs
        operations: {
          findUnique: {
            args: Prisma.PlatformUserSessionFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformUserSessionPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.PlatformUserSessionFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformUserSessionPayload>
          }
          findFirst: {
            args: Prisma.PlatformUserSessionFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformUserSessionPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.PlatformUserSessionFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformUserSessionPayload>
          }
          findMany: {
            args: Prisma.PlatformUserSessionFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformUserSessionPayload>[]
          }
          create: {
            args: Prisma.PlatformUserSessionCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformUserSessionPayload>
          }
          createMany: {
            args: Prisma.PlatformUserSessionCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.PlatformUserSessionCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformUserSessionPayload>[]
          }
          delete: {
            args: Prisma.PlatformUserSessionDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformUserSessionPayload>
          }
          update: {
            args: Prisma.PlatformUserSessionUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformUserSessionPayload>
          }
          deleteMany: {
            args: Prisma.PlatformUserSessionDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.PlatformUserSessionUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.PlatformUserSessionUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformUserSessionPayload>[]
          }
          upsert: {
            args: Prisma.PlatformUserSessionUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformUserSessionPayload>
          }
          aggregate: {
            args: Prisma.PlatformUserSessionAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregatePlatformUserSession>
          }
          groupBy: {
            args: Prisma.PlatformUserSessionGroupByArgs<ExtArgs>
            result: $Utils.Optional<PlatformUserSessionGroupByOutputType>[]
          }
          count: {
            args: Prisma.PlatformUserSessionCountArgs<ExtArgs>
            result: $Utils.Optional<PlatformUserSessionCountAggregateOutputType> | number
          }
        }
      }
      PlatformIpAllowlist: {
        payload: Prisma.$PlatformIpAllowlistPayload<ExtArgs>
        fields: Prisma.PlatformIpAllowlistFieldRefs
        operations: {
          findUnique: {
            args: Prisma.PlatformIpAllowlistFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformIpAllowlistPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.PlatformIpAllowlistFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformIpAllowlistPayload>
          }
          findFirst: {
            args: Prisma.PlatformIpAllowlistFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformIpAllowlistPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.PlatformIpAllowlistFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformIpAllowlistPayload>
          }
          findMany: {
            args: Prisma.PlatformIpAllowlistFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformIpAllowlistPayload>[]
          }
          create: {
            args: Prisma.PlatformIpAllowlistCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformIpAllowlistPayload>
          }
          createMany: {
            args: Prisma.PlatformIpAllowlistCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.PlatformIpAllowlistCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformIpAllowlistPayload>[]
          }
          delete: {
            args: Prisma.PlatformIpAllowlistDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformIpAllowlistPayload>
          }
          update: {
            args: Prisma.PlatformIpAllowlistUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformIpAllowlistPayload>
          }
          deleteMany: {
            args: Prisma.PlatformIpAllowlistDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.PlatformIpAllowlistUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.PlatformIpAllowlistUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformIpAllowlistPayload>[]
          }
          upsert: {
            args: Prisma.PlatformIpAllowlistUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformIpAllowlistPayload>
          }
          aggregate: {
            args: Prisma.PlatformIpAllowlistAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregatePlatformIpAllowlist>
          }
          groupBy: {
            args: Prisma.PlatformIpAllowlistGroupByArgs<ExtArgs>
            result: $Utils.Optional<PlatformIpAllowlistGroupByOutputType>[]
          }
          count: {
            args: Prisma.PlatformIpAllowlistCountArgs<ExtArgs>
            result: $Utils.Optional<PlatformIpAllowlistCountAggregateOutputType> | number
          }
        }
      }
      PlatformAuditLog: {
        payload: Prisma.$PlatformAuditLogPayload<ExtArgs>
        fields: Prisma.PlatformAuditLogFieldRefs
        operations: {
          findUnique: {
            args: Prisma.PlatformAuditLogFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformAuditLogPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.PlatformAuditLogFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformAuditLogPayload>
          }
          findFirst: {
            args: Prisma.PlatformAuditLogFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformAuditLogPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.PlatformAuditLogFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformAuditLogPayload>
          }
          findMany: {
            args: Prisma.PlatformAuditLogFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformAuditLogPayload>[]
          }
          create: {
            args: Prisma.PlatformAuditLogCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformAuditLogPayload>
          }
          createMany: {
            args: Prisma.PlatformAuditLogCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.PlatformAuditLogCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformAuditLogPayload>[]
          }
          delete: {
            args: Prisma.PlatformAuditLogDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformAuditLogPayload>
          }
          update: {
            args: Prisma.PlatformAuditLogUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformAuditLogPayload>
          }
          deleteMany: {
            args: Prisma.PlatformAuditLogDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.PlatformAuditLogUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.PlatformAuditLogUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformAuditLogPayload>[]
          }
          upsert: {
            args: Prisma.PlatformAuditLogUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PlatformAuditLogPayload>
          }
          aggregate: {
            args: Prisma.PlatformAuditLogAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregatePlatformAuditLog>
          }
          groupBy: {
            args: Prisma.PlatformAuditLogGroupByArgs<ExtArgs>
            result: $Utils.Optional<PlatformAuditLogGroupByOutputType>[]
          }
          count: {
            args: Prisma.PlatformAuditLogCountArgs<ExtArgs>
            result: $Utils.Optional<PlatformAuditLogCountAggregateOutputType> | number
          }
        }
      }
      VendorLicense: {
        payload: Prisma.$VendorLicensePayload<ExtArgs>
        fields: Prisma.VendorLicenseFieldRefs
        operations: {
          findUnique: {
            args: Prisma.VendorLicenseFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$VendorLicensePayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.VendorLicenseFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$VendorLicensePayload>
          }
          findFirst: {
            args: Prisma.VendorLicenseFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$VendorLicensePayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.VendorLicenseFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$VendorLicensePayload>
          }
          findMany: {
            args: Prisma.VendorLicenseFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$VendorLicensePayload>[]
          }
          create: {
            args: Prisma.VendorLicenseCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$VendorLicensePayload>
          }
          createMany: {
            args: Prisma.VendorLicenseCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.VendorLicenseCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$VendorLicensePayload>[]
          }
          delete: {
            args: Prisma.VendorLicenseDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$VendorLicensePayload>
          }
          update: {
            args: Prisma.VendorLicenseUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$VendorLicensePayload>
          }
          deleteMany: {
            args: Prisma.VendorLicenseDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.VendorLicenseUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.VendorLicenseUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$VendorLicensePayload>[]
          }
          upsert: {
            args: Prisma.VendorLicenseUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$VendorLicensePayload>
          }
          aggregate: {
            args: Prisma.VendorLicenseAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateVendorLicense>
          }
          groupBy: {
            args: Prisma.VendorLicenseGroupByArgs<ExtArgs>
            result: $Utils.Optional<VendorLicenseGroupByOutputType>[]
          }
          count: {
            args: Prisma.VendorLicenseCountArgs<ExtArgs>
            result: $Utils.Optional<VendorLicenseCountAggregateOutputType> | number
          }
        }
      }
      VendorInstall: {
        payload: Prisma.$VendorInstallPayload<ExtArgs>
        fields: Prisma.VendorInstallFieldRefs
        operations: {
          findUnique: {
            args: Prisma.VendorInstallFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$VendorInstallPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.VendorInstallFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$VendorInstallPayload>
          }
          findFirst: {
            args: Prisma.VendorInstallFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$VendorInstallPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.VendorInstallFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$VendorInstallPayload>
          }
          findMany: {
            args: Prisma.VendorInstallFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$VendorInstallPayload>[]
          }
          create: {
            args: Prisma.VendorInstallCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$VendorInstallPayload>
          }
          createMany: {
            args: Prisma.VendorInstallCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.VendorInstallCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$VendorInstallPayload>[]
          }
          delete: {
            args: Prisma.VendorInstallDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$VendorInstallPayload>
          }
          update: {
            args: Prisma.VendorInstallUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$VendorInstallPayload>
          }
          deleteMany: {
            args: Prisma.VendorInstallDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.VendorInstallUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.VendorInstallUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$VendorInstallPayload>[]
          }
          upsert: {
            args: Prisma.VendorInstallUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$VendorInstallPayload>
          }
          aggregate: {
            args: Prisma.VendorInstallAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateVendorInstall>
          }
          groupBy: {
            args: Prisma.VendorInstallGroupByArgs<ExtArgs>
            result: $Utils.Optional<VendorInstallGroupByOutputType>[]
          }
          count: {
            args: Prisma.VendorInstallCountArgs<ExtArgs>
            result: $Utils.Optional<VendorInstallCountAggregateOutputType> | number
          }
        }
      }
    }
  } & {
    other: {
      payload: any
      operations: {
        $executeRaw: {
          args: [query: TemplateStringsArray | Prisma.Sql, ...values: any[]],
          result: any
        }
        $executeRawUnsafe: {
          args: [query: string, ...values: any[]],
          result: any
        }
        $queryRaw: {
          args: [query: TemplateStringsArray | Prisma.Sql, ...values: any[]],
          result: any
        }
        $queryRawUnsafe: {
          args: [query: string, ...values: any[]],
          result: any
        }
      }
    }
  }
  export const defineExtension: $Extensions.ExtendsHook<"define", Prisma.TypeMapCb, $Extensions.DefaultArgs>
  export type DefaultPrismaClient = PrismaClient
  export type ErrorFormat = 'pretty' | 'colorless' | 'minimal'
  export interface PrismaClientOptions {
    /**
     * Overwrites the datasource url from your schema.prisma file
     */
    datasources?: Datasources
    /**
     * Overwrites the datasource url from your schema.prisma file
     */
    datasourceUrl?: string
    /**
     * @default "colorless"
     */
    errorFormat?: ErrorFormat
    /**
     * @example
     * ```
     * // Shorthand for `emit: 'stdout'`
     * log: ['query', 'info', 'warn', 'error']
     * 
     * // Emit as events only
     * log: [
     *   { emit: 'event', level: 'query' },
     *   { emit: 'event', level: 'info' },
     *   { emit: 'event', level: 'warn' }
     *   { emit: 'event', level: 'error' }
     * ]
     * 
     * / Emit as events and log to stdout
     * og: [
     *  { emit: 'stdout', level: 'query' },
     *  { emit: 'stdout', level: 'info' },
     *  { emit: 'stdout', level: 'warn' }
     *  { emit: 'stdout', level: 'error' }
     * 
     * ```
     * Read more in our [docs](https://www.prisma.io/docs/reference/tools-and-interfaces/prisma-client/logging#the-log-option).
     */
    log?: (LogLevel | LogDefinition)[]
    /**
     * The default values for transactionOptions
     * maxWait ?= 2000
     * timeout ?= 5000
     */
    transactionOptions?: {
      maxWait?: number
      timeout?: number
      isolationLevel?: Prisma.TransactionIsolationLevel
    }
    /**
     * Instance of a Driver Adapter, e.g., like one provided by `@prisma/adapter-planetscale`
     */
    adapter?: runtime.SqlDriverAdapterFactory | null
    /**
     * Global configuration for omitting model fields by default.
     * 
     * @example
     * ```
     * const prisma = new PrismaClient({
     *   omit: {
     *     user: {
     *       password: true
     *     }
     *   }
     * })
     * ```
     */
    omit?: Prisma.GlobalOmitConfig
  }
  export type GlobalOmitConfig = {
    blogPost?: BlogPostOmit
    adminSession?: AdminSessionOmit
    platformTenant?: PlatformTenantOmit
    platformIntegrationConnection?: PlatformIntegrationConnectionOmit
    platformSsoConfig?: PlatformSsoConfigOmit
    platformDataResidency?: PlatformDataResidencyOmit
    platformUser?: PlatformUserOmit
    platformUserSession?: PlatformUserSessionOmit
    platformIpAllowlist?: PlatformIpAllowlistOmit
    platformAuditLog?: PlatformAuditLogOmit
    vendorLicense?: VendorLicenseOmit
    vendorInstall?: VendorInstallOmit
  }

  /* Types for Logging */
  export type LogLevel = 'info' | 'query' | 'warn' | 'error'
  export type LogDefinition = {
    level: LogLevel
    emit: 'stdout' | 'event'
  }

  export type CheckIsLogLevel<T> = T extends LogLevel ? T : never;

  export type GetLogType<T> = CheckIsLogLevel<
    T extends LogDefinition ? T['level'] : T
  >;

  export type GetEvents<T extends any[]> = T extends Array<LogLevel | LogDefinition>
    ? GetLogType<T[number]>
    : never;

  export type QueryEvent = {
    timestamp: Date
    query: string
    params: string
    duration: number
    target: string
  }

  export type LogEvent = {
    timestamp: Date
    message: string
    target: string
  }
  /* End Types for Logging */


  export type PrismaAction =
    | 'findUnique'
    | 'findUniqueOrThrow'
    | 'findMany'
    | 'findFirst'
    | 'findFirstOrThrow'
    | 'create'
    | 'createMany'
    | 'createManyAndReturn'
    | 'update'
    | 'updateMany'
    | 'updateManyAndReturn'
    | 'upsert'
    | 'delete'
    | 'deleteMany'
    | 'executeRaw'
    | 'queryRaw'
    | 'aggregate'
    | 'count'
    | 'runCommandRaw'
    | 'findRaw'
    | 'groupBy'

  // tested in getLogLevel.test.ts
  export function getLogLevel(log: Array<LogLevel | LogDefinition>): LogLevel | undefined;

  /**
   * `PrismaClient` proxy available in interactive transactions.
   */
  export type TransactionClient = Omit<Prisma.DefaultPrismaClient, runtime.ITXClientDenyList>

  export type Datasource = {
    url?: string
  }

  /**
   * Count Types
   */


  /**
   * Count Type PlatformTenantCountOutputType
   */

  export type PlatformTenantCountOutputType = {
    users: number
    integrations: number
    ipAllowlist: number
  }

  export type PlatformTenantCountOutputTypeSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    users?: boolean | PlatformTenantCountOutputTypeCountUsersArgs
    integrations?: boolean | PlatformTenantCountOutputTypeCountIntegrationsArgs
    ipAllowlist?: boolean | PlatformTenantCountOutputTypeCountIpAllowlistArgs
  }

  // Custom InputTypes
  /**
   * PlatformTenantCountOutputType without action
   */
  export type PlatformTenantCountOutputTypeDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformTenantCountOutputType
     */
    select?: PlatformTenantCountOutputTypeSelect<ExtArgs> | null
  }

  /**
   * PlatformTenantCountOutputType without action
   */
  export type PlatformTenantCountOutputTypeCountUsersArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: PlatformUserWhereInput
  }

  /**
   * PlatformTenantCountOutputType without action
   */
  export type PlatformTenantCountOutputTypeCountIntegrationsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: PlatformIntegrationConnectionWhereInput
  }

  /**
   * PlatformTenantCountOutputType without action
   */
  export type PlatformTenantCountOutputTypeCountIpAllowlistArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: PlatformIpAllowlistWhereInput
  }


  /**
   * Count Type PlatformUserCountOutputType
   */

  export type PlatformUserCountOutputType = {
    sessions: number
  }

  export type PlatformUserCountOutputTypeSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    sessions?: boolean | PlatformUserCountOutputTypeCountSessionsArgs
  }

  // Custom InputTypes
  /**
   * PlatformUserCountOutputType without action
   */
  export type PlatformUserCountOutputTypeDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformUserCountOutputType
     */
    select?: PlatformUserCountOutputTypeSelect<ExtArgs> | null
  }

  /**
   * PlatformUserCountOutputType without action
   */
  export type PlatformUserCountOutputTypeCountSessionsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: PlatformUserSessionWhereInput
  }


  /**
   * Count Type VendorLicenseCountOutputType
   */

  export type VendorLicenseCountOutputType = {
    installs: number
  }

  export type VendorLicenseCountOutputTypeSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    installs?: boolean | VendorLicenseCountOutputTypeCountInstallsArgs
  }

  // Custom InputTypes
  /**
   * VendorLicenseCountOutputType without action
   */
  export type VendorLicenseCountOutputTypeDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the VendorLicenseCountOutputType
     */
    select?: VendorLicenseCountOutputTypeSelect<ExtArgs> | null
  }

  /**
   * VendorLicenseCountOutputType without action
   */
  export type VendorLicenseCountOutputTypeCountInstallsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: VendorInstallWhereInput
  }


  /**
   * Models
   */

  /**
   * Model BlogPost
   */

  export type AggregateBlogPost = {
    _count: BlogPostCountAggregateOutputType | null
    _min: BlogPostMinAggregateOutputType | null
    _max: BlogPostMaxAggregateOutputType | null
  }

  export type BlogPostMinAggregateOutputType = {
    id: string | null
    slug: string | null
    title: string | null
    excerpt: string | null
    content: string | null
    coverGradient: string | null
    category: string | null
    readTime: string | null
    featured: boolean | null
    published: boolean | null
    publishedAt: Date | null
    titleMk: string | null
    excerptMk: string | null
    contentMk: string | null
    categoryMk: string | null
    readTimeMk: string | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type BlogPostMaxAggregateOutputType = {
    id: string | null
    slug: string | null
    title: string | null
    excerpt: string | null
    content: string | null
    coverGradient: string | null
    category: string | null
    readTime: string | null
    featured: boolean | null
    published: boolean | null
    publishedAt: Date | null
    titleMk: string | null
    excerptMk: string | null
    contentMk: string | null
    categoryMk: string | null
    readTimeMk: string | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type BlogPostCountAggregateOutputType = {
    id: number
    slug: number
    title: number
    excerpt: number
    content: number
    coverGradient: number
    category: number
    readTime: number
    featured: number
    published: number
    publishedAt: number
    titleMk: number
    excerptMk: number
    contentMk: number
    categoryMk: number
    readTimeMk: number
    createdAt: number
    updatedAt: number
    _all: number
  }


  export type BlogPostMinAggregateInputType = {
    id?: true
    slug?: true
    title?: true
    excerpt?: true
    content?: true
    coverGradient?: true
    category?: true
    readTime?: true
    featured?: true
    published?: true
    publishedAt?: true
    titleMk?: true
    excerptMk?: true
    contentMk?: true
    categoryMk?: true
    readTimeMk?: true
    createdAt?: true
    updatedAt?: true
  }

  export type BlogPostMaxAggregateInputType = {
    id?: true
    slug?: true
    title?: true
    excerpt?: true
    content?: true
    coverGradient?: true
    category?: true
    readTime?: true
    featured?: true
    published?: true
    publishedAt?: true
    titleMk?: true
    excerptMk?: true
    contentMk?: true
    categoryMk?: true
    readTimeMk?: true
    createdAt?: true
    updatedAt?: true
  }

  export type BlogPostCountAggregateInputType = {
    id?: true
    slug?: true
    title?: true
    excerpt?: true
    content?: true
    coverGradient?: true
    category?: true
    readTime?: true
    featured?: true
    published?: true
    publishedAt?: true
    titleMk?: true
    excerptMk?: true
    contentMk?: true
    categoryMk?: true
    readTimeMk?: true
    createdAt?: true
    updatedAt?: true
    _all?: true
  }

  export type BlogPostAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which BlogPost to aggregate.
     */
    where?: BlogPostWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of BlogPosts to fetch.
     */
    orderBy?: BlogPostOrderByWithRelationInput | BlogPostOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: BlogPostWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` BlogPosts from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` BlogPosts.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned BlogPosts
    **/
    _count?: true | BlogPostCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: BlogPostMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: BlogPostMaxAggregateInputType
  }

  export type GetBlogPostAggregateType<T extends BlogPostAggregateArgs> = {
        [P in keyof T & keyof AggregateBlogPost]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateBlogPost[P]>
      : GetScalarType<T[P], AggregateBlogPost[P]>
  }




  export type BlogPostGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: BlogPostWhereInput
    orderBy?: BlogPostOrderByWithAggregationInput | BlogPostOrderByWithAggregationInput[]
    by: BlogPostScalarFieldEnum[] | BlogPostScalarFieldEnum
    having?: BlogPostScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: BlogPostCountAggregateInputType | true
    _min?: BlogPostMinAggregateInputType
    _max?: BlogPostMaxAggregateInputType
  }

  export type BlogPostGroupByOutputType = {
    id: string
    slug: string
    title: string
    excerpt: string
    content: string
    coverGradient: string
    category: string
    readTime: string
    featured: boolean
    published: boolean
    publishedAt: Date | null
    titleMk: string | null
    excerptMk: string | null
    contentMk: string | null
    categoryMk: string | null
    readTimeMk: string | null
    createdAt: Date
    updatedAt: Date
    _count: BlogPostCountAggregateOutputType | null
    _min: BlogPostMinAggregateOutputType | null
    _max: BlogPostMaxAggregateOutputType | null
  }

  type GetBlogPostGroupByPayload<T extends BlogPostGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<BlogPostGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof BlogPostGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], BlogPostGroupByOutputType[P]>
            : GetScalarType<T[P], BlogPostGroupByOutputType[P]>
        }
      >
    >


  export type BlogPostSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    slug?: boolean
    title?: boolean
    excerpt?: boolean
    content?: boolean
    coverGradient?: boolean
    category?: boolean
    readTime?: boolean
    featured?: boolean
    published?: boolean
    publishedAt?: boolean
    titleMk?: boolean
    excerptMk?: boolean
    contentMk?: boolean
    categoryMk?: boolean
    readTimeMk?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }, ExtArgs["result"]["blogPost"]>

  export type BlogPostSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    slug?: boolean
    title?: boolean
    excerpt?: boolean
    content?: boolean
    coverGradient?: boolean
    category?: boolean
    readTime?: boolean
    featured?: boolean
    published?: boolean
    publishedAt?: boolean
    titleMk?: boolean
    excerptMk?: boolean
    contentMk?: boolean
    categoryMk?: boolean
    readTimeMk?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }, ExtArgs["result"]["blogPost"]>

  export type BlogPostSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    slug?: boolean
    title?: boolean
    excerpt?: boolean
    content?: boolean
    coverGradient?: boolean
    category?: boolean
    readTime?: boolean
    featured?: boolean
    published?: boolean
    publishedAt?: boolean
    titleMk?: boolean
    excerptMk?: boolean
    contentMk?: boolean
    categoryMk?: boolean
    readTimeMk?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }, ExtArgs["result"]["blogPost"]>

  export type BlogPostSelectScalar = {
    id?: boolean
    slug?: boolean
    title?: boolean
    excerpt?: boolean
    content?: boolean
    coverGradient?: boolean
    category?: boolean
    readTime?: boolean
    featured?: boolean
    published?: boolean
    publishedAt?: boolean
    titleMk?: boolean
    excerptMk?: boolean
    contentMk?: boolean
    categoryMk?: boolean
    readTimeMk?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }

  export type BlogPostOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "slug" | "title" | "excerpt" | "content" | "coverGradient" | "category" | "readTime" | "featured" | "published" | "publishedAt" | "titleMk" | "excerptMk" | "contentMk" | "categoryMk" | "readTimeMk" | "createdAt" | "updatedAt", ExtArgs["result"]["blogPost"]>

  export type $BlogPostPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "BlogPost"
    objects: {}
    scalars: $Extensions.GetPayloadResult<{
      id: string
      slug: string
      title: string
      excerpt: string
      content: string
      coverGradient: string
      category: string
      readTime: string
      featured: boolean
      published: boolean
      publishedAt: Date | null
      titleMk: string | null
      excerptMk: string | null
      contentMk: string | null
      categoryMk: string | null
      readTimeMk: string | null
      createdAt: Date
      updatedAt: Date
    }, ExtArgs["result"]["blogPost"]>
    composites: {}
  }

  type BlogPostGetPayload<S extends boolean | null | undefined | BlogPostDefaultArgs> = $Result.GetResult<Prisma.$BlogPostPayload, S>

  type BlogPostCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<BlogPostFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: BlogPostCountAggregateInputType | true
    }

  export interface BlogPostDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['BlogPost'], meta: { name: 'BlogPost' } }
    /**
     * Find zero or one BlogPost that matches the filter.
     * @param {BlogPostFindUniqueArgs} args - Arguments to find a BlogPost
     * @example
     * // Get one BlogPost
     * const blogPost = await prisma.blogPost.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends BlogPostFindUniqueArgs>(args: SelectSubset<T, BlogPostFindUniqueArgs<ExtArgs>>): Prisma__BlogPostClient<$Result.GetResult<Prisma.$BlogPostPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one BlogPost that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {BlogPostFindUniqueOrThrowArgs} args - Arguments to find a BlogPost
     * @example
     * // Get one BlogPost
     * const blogPost = await prisma.blogPost.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends BlogPostFindUniqueOrThrowArgs>(args: SelectSubset<T, BlogPostFindUniqueOrThrowArgs<ExtArgs>>): Prisma__BlogPostClient<$Result.GetResult<Prisma.$BlogPostPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first BlogPost that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {BlogPostFindFirstArgs} args - Arguments to find a BlogPost
     * @example
     * // Get one BlogPost
     * const blogPost = await prisma.blogPost.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends BlogPostFindFirstArgs>(args?: SelectSubset<T, BlogPostFindFirstArgs<ExtArgs>>): Prisma__BlogPostClient<$Result.GetResult<Prisma.$BlogPostPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first BlogPost that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {BlogPostFindFirstOrThrowArgs} args - Arguments to find a BlogPost
     * @example
     * // Get one BlogPost
     * const blogPost = await prisma.blogPost.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends BlogPostFindFirstOrThrowArgs>(args?: SelectSubset<T, BlogPostFindFirstOrThrowArgs<ExtArgs>>): Prisma__BlogPostClient<$Result.GetResult<Prisma.$BlogPostPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more BlogPosts that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {BlogPostFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all BlogPosts
     * const blogPosts = await prisma.blogPost.findMany()
     * 
     * // Get first 10 BlogPosts
     * const blogPosts = await prisma.blogPost.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const blogPostWithIdOnly = await prisma.blogPost.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends BlogPostFindManyArgs>(args?: SelectSubset<T, BlogPostFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$BlogPostPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a BlogPost.
     * @param {BlogPostCreateArgs} args - Arguments to create a BlogPost.
     * @example
     * // Create one BlogPost
     * const BlogPost = await prisma.blogPost.create({
     *   data: {
     *     // ... data to create a BlogPost
     *   }
     * })
     * 
     */
    create<T extends BlogPostCreateArgs>(args: SelectSubset<T, BlogPostCreateArgs<ExtArgs>>): Prisma__BlogPostClient<$Result.GetResult<Prisma.$BlogPostPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many BlogPosts.
     * @param {BlogPostCreateManyArgs} args - Arguments to create many BlogPosts.
     * @example
     * // Create many BlogPosts
     * const blogPost = await prisma.blogPost.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends BlogPostCreateManyArgs>(args?: SelectSubset<T, BlogPostCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many BlogPosts and returns the data saved in the database.
     * @param {BlogPostCreateManyAndReturnArgs} args - Arguments to create many BlogPosts.
     * @example
     * // Create many BlogPosts
     * const blogPost = await prisma.blogPost.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many BlogPosts and only return the `id`
     * const blogPostWithIdOnly = await prisma.blogPost.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends BlogPostCreateManyAndReturnArgs>(args?: SelectSubset<T, BlogPostCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$BlogPostPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a BlogPost.
     * @param {BlogPostDeleteArgs} args - Arguments to delete one BlogPost.
     * @example
     * // Delete one BlogPost
     * const BlogPost = await prisma.blogPost.delete({
     *   where: {
     *     // ... filter to delete one BlogPost
     *   }
     * })
     * 
     */
    delete<T extends BlogPostDeleteArgs>(args: SelectSubset<T, BlogPostDeleteArgs<ExtArgs>>): Prisma__BlogPostClient<$Result.GetResult<Prisma.$BlogPostPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one BlogPost.
     * @param {BlogPostUpdateArgs} args - Arguments to update one BlogPost.
     * @example
     * // Update one BlogPost
     * const blogPost = await prisma.blogPost.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends BlogPostUpdateArgs>(args: SelectSubset<T, BlogPostUpdateArgs<ExtArgs>>): Prisma__BlogPostClient<$Result.GetResult<Prisma.$BlogPostPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more BlogPosts.
     * @param {BlogPostDeleteManyArgs} args - Arguments to filter BlogPosts to delete.
     * @example
     * // Delete a few BlogPosts
     * const { count } = await prisma.blogPost.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends BlogPostDeleteManyArgs>(args?: SelectSubset<T, BlogPostDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more BlogPosts.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {BlogPostUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many BlogPosts
     * const blogPost = await prisma.blogPost.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends BlogPostUpdateManyArgs>(args: SelectSubset<T, BlogPostUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more BlogPosts and returns the data updated in the database.
     * @param {BlogPostUpdateManyAndReturnArgs} args - Arguments to update many BlogPosts.
     * @example
     * // Update many BlogPosts
     * const blogPost = await prisma.blogPost.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more BlogPosts and only return the `id`
     * const blogPostWithIdOnly = await prisma.blogPost.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends BlogPostUpdateManyAndReturnArgs>(args: SelectSubset<T, BlogPostUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$BlogPostPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one BlogPost.
     * @param {BlogPostUpsertArgs} args - Arguments to update or create a BlogPost.
     * @example
     * // Update or create a BlogPost
     * const blogPost = await prisma.blogPost.upsert({
     *   create: {
     *     // ... data to create a BlogPost
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the BlogPost we want to update
     *   }
     * })
     */
    upsert<T extends BlogPostUpsertArgs>(args: SelectSubset<T, BlogPostUpsertArgs<ExtArgs>>): Prisma__BlogPostClient<$Result.GetResult<Prisma.$BlogPostPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of BlogPosts.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {BlogPostCountArgs} args - Arguments to filter BlogPosts to count.
     * @example
     * // Count the number of BlogPosts
     * const count = await prisma.blogPost.count({
     *   where: {
     *     // ... the filter for the BlogPosts we want to count
     *   }
     * })
    **/
    count<T extends BlogPostCountArgs>(
      args?: Subset<T, BlogPostCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], BlogPostCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a BlogPost.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {BlogPostAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends BlogPostAggregateArgs>(args: Subset<T, BlogPostAggregateArgs>): Prisma.PrismaPromise<GetBlogPostAggregateType<T>>

    /**
     * Group by BlogPost.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {BlogPostGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends BlogPostGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: BlogPostGroupByArgs['orderBy'] }
        : { orderBy?: BlogPostGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, BlogPostGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetBlogPostGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the BlogPost model
   */
  readonly fields: BlogPostFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for BlogPost.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__BlogPostClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the BlogPost model
   */
  interface BlogPostFieldRefs {
    readonly id: FieldRef<"BlogPost", 'String'>
    readonly slug: FieldRef<"BlogPost", 'String'>
    readonly title: FieldRef<"BlogPost", 'String'>
    readonly excerpt: FieldRef<"BlogPost", 'String'>
    readonly content: FieldRef<"BlogPost", 'String'>
    readonly coverGradient: FieldRef<"BlogPost", 'String'>
    readonly category: FieldRef<"BlogPost", 'String'>
    readonly readTime: FieldRef<"BlogPost", 'String'>
    readonly featured: FieldRef<"BlogPost", 'Boolean'>
    readonly published: FieldRef<"BlogPost", 'Boolean'>
    readonly publishedAt: FieldRef<"BlogPost", 'DateTime'>
    readonly titleMk: FieldRef<"BlogPost", 'String'>
    readonly excerptMk: FieldRef<"BlogPost", 'String'>
    readonly contentMk: FieldRef<"BlogPost", 'String'>
    readonly categoryMk: FieldRef<"BlogPost", 'String'>
    readonly readTimeMk: FieldRef<"BlogPost", 'String'>
    readonly createdAt: FieldRef<"BlogPost", 'DateTime'>
    readonly updatedAt: FieldRef<"BlogPost", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * BlogPost findUnique
   */
  export type BlogPostFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the BlogPost
     */
    select?: BlogPostSelect<ExtArgs> | null
    /**
     * Omit specific fields from the BlogPost
     */
    omit?: BlogPostOmit<ExtArgs> | null
    /**
     * Filter, which BlogPost to fetch.
     */
    where: BlogPostWhereUniqueInput
  }

  /**
   * BlogPost findUniqueOrThrow
   */
  export type BlogPostFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the BlogPost
     */
    select?: BlogPostSelect<ExtArgs> | null
    /**
     * Omit specific fields from the BlogPost
     */
    omit?: BlogPostOmit<ExtArgs> | null
    /**
     * Filter, which BlogPost to fetch.
     */
    where: BlogPostWhereUniqueInput
  }

  /**
   * BlogPost findFirst
   */
  export type BlogPostFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the BlogPost
     */
    select?: BlogPostSelect<ExtArgs> | null
    /**
     * Omit specific fields from the BlogPost
     */
    omit?: BlogPostOmit<ExtArgs> | null
    /**
     * Filter, which BlogPost to fetch.
     */
    where?: BlogPostWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of BlogPosts to fetch.
     */
    orderBy?: BlogPostOrderByWithRelationInput | BlogPostOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for BlogPosts.
     */
    cursor?: BlogPostWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` BlogPosts from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` BlogPosts.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of BlogPosts.
     */
    distinct?: BlogPostScalarFieldEnum | BlogPostScalarFieldEnum[]
  }

  /**
   * BlogPost findFirstOrThrow
   */
  export type BlogPostFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the BlogPost
     */
    select?: BlogPostSelect<ExtArgs> | null
    /**
     * Omit specific fields from the BlogPost
     */
    omit?: BlogPostOmit<ExtArgs> | null
    /**
     * Filter, which BlogPost to fetch.
     */
    where?: BlogPostWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of BlogPosts to fetch.
     */
    orderBy?: BlogPostOrderByWithRelationInput | BlogPostOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for BlogPosts.
     */
    cursor?: BlogPostWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` BlogPosts from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` BlogPosts.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of BlogPosts.
     */
    distinct?: BlogPostScalarFieldEnum | BlogPostScalarFieldEnum[]
  }

  /**
   * BlogPost findMany
   */
  export type BlogPostFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the BlogPost
     */
    select?: BlogPostSelect<ExtArgs> | null
    /**
     * Omit specific fields from the BlogPost
     */
    omit?: BlogPostOmit<ExtArgs> | null
    /**
     * Filter, which BlogPosts to fetch.
     */
    where?: BlogPostWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of BlogPosts to fetch.
     */
    orderBy?: BlogPostOrderByWithRelationInput | BlogPostOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing BlogPosts.
     */
    cursor?: BlogPostWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` BlogPosts from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` BlogPosts.
     */
    skip?: number
    distinct?: BlogPostScalarFieldEnum | BlogPostScalarFieldEnum[]
  }

  /**
   * BlogPost create
   */
  export type BlogPostCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the BlogPost
     */
    select?: BlogPostSelect<ExtArgs> | null
    /**
     * Omit specific fields from the BlogPost
     */
    omit?: BlogPostOmit<ExtArgs> | null
    /**
     * The data needed to create a BlogPost.
     */
    data: XOR<BlogPostCreateInput, BlogPostUncheckedCreateInput>
  }

  /**
   * BlogPost createMany
   */
  export type BlogPostCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many BlogPosts.
     */
    data: BlogPostCreateManyInput | BlogPostCreateManyInput[]
  }

  /**
   * BlogPost createManyAndReturn
   */
  export type BlogPostCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the BlogPost
     */
    select?: BlogPostSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the BlogPost
     */
    omit?: BlogPostOmit<ExtArgs> | null
    /**
     * The data used to create many BlogPosts.
     */
    data: BlogPostCreateManyInput | BlogPostCreateManyInput[]
  }

  /**
   * BlogPost update
   */
  export type BlogPostUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the BlogPost
     */
    select?: BlogPostSelect<ExtArgs> | null
    /**
     * Omit specific fields from the BlogPost
     */
    omit?: BlogPostOmit<ExtArgs> | null
    /**
     * The data needed to update a BlogPost.
     */
    data: XOR<BlogPostUpdateInput, BlogPostUncheckedUpdateInput>
    /**
     * Choose, which BlogPost to update.
     */
    where: BlogPostWhereUniqueInput
  }

  /**
   * BlogPost updateMany
   */
  export type BlogPostUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update BlogPosts.
     */
    data: XOR<BlogPostUpdateManyMutationInput, BlogPostUncheckedUpdateManyInput>
    /**
     * Filter which BlogPosts to update
     */
    where?: BlogPostWhereInput
    /**
     * Limit how many BlogPosts to update.
     */
    limit?: number
  }

  /**
   * BlogPost updateManyAndReturn
   */
  export type BlogPostUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the BlogPost
     */
    select?: BlogPostSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the BlogPost
     */
    omit?: BlogPostOmit<ExtArgs> | null
    /**
     * The data used to update BlogPosts.
     */
    data: XOR<BlogPostUpdateManyMutationInput, BlogPostUncheckedUpdateManyInput>
    /**
     * Filter which BlogPosts to update
     */
    where?: BlogPostWhereInput
    /**
     * Limit how many BlogPosts to update.
     */
    limit?: number
  }

  /**
   * BlogPost upsert
   */
  export type BlogPostUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the BlogPost
     */
    select?: BlogPostSelect<ExtArgs> | null
    /**
     * Omit specific fields from the BlogPost
     */
    omit?: BlogPostOmit<ExtArgs> | null
    /**
     * The filter to search for the BlogPost to update in case it exists.
     */
    where: BlogPostWhereUniqueInput
    /**
     * In case the BlogPost found by the `where` argument doesn't exist, create a new BlogPost with this data.
     */
    create: XOR<BlogPostCreateInput, BlogPostUncheckedCreateInput>
    /**
     * In case the BlogPost was found with the provided `where` argument, update it with this data.
     */
    update: XOR<BlogPostUpdateInput, BlogPostUncheckedUpdateInput>
  }

  /**
   * BlogPost delete
   */
  export type BlogPostDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the BlogPost
     */
    select?: BlogPostSelect<ExtArgs> | null
    /**
     * Omit specific fields from the BlogPost
     */
    omit?: BlogPostOmit<ExtArgs> | null
    /**
     * Filter which BlogPost to delete.
     */
    where: BlogPostWhereUniqueInput
  }

  /**
   * BlogPost deleteMany
   */
  export type BlogPostDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which BlogPosts to delete
     */
    where?: BlogPostWhereInput
    /**
     * Limit how many BlogPosts to delete.
     */
    limit?: number
  }

  /**
   * BlogPost without action
   */
  export type BlogPostDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the BlogPost
     */
    select?: BlogPostSelect<ExtArgs> | null
    /**
     * Omit specific fields from the BlogPost
     */
    omit?: BlogPostOmit<ExtArgs> | null
  }


  /**
   * Model AdminSession
   */

  export type AggregateAdminSession = {
    _count: AdminSessionCountAggregateOutputType | null
    _min: AdminSessionMinAggregateOutputType | null
    _max: AdminSessionMaxAggregateOutputType | null
  }

  export type AdminSessionMinAggregateOutputType = {
    id: string | null
    token: string | null
    expiresAt: Date | null
    createdAt: Date | null
  }

  export type AdminSessionMaxAggregateOutputType = {
    id: string | null
    token: string | null
    expiresAt: Date | null
    createdAt: Date | null
  }

  export type AdminSessionCountAggregateOutputType = {
    id: number
    token: number
    expiresAt: number
    createdAt: number
    _all: number
  }


  export type AdminSessionMinAggregateInputType = {
    id?: true
    token?: true
    expiresAt?: true
    createdAt?: true
  }

  export type AdminSessionMaxAggregateInputType = {
    id?: true
    token?: true
    expiresAt?: true
    createdAt?: true
  }

  export type AdminSessionCountAggregateInputType = {
    id?: true
    token?: true
    expiresAt?: true
    createdAt?: true
    _all?: true
  }

  export type AdminSessionAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which AdminSession to aggregate.
     */
    where?: AdminSessionWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of AdminSessions to fetch.
     */
    orderBy?: AdminSessionOrderByWithRelationInput | AdminSessionOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: AdminSessionWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` AdminSessions from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` AdminSessions.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned AdminSessions
    **/
    _count?: true | AdminSessionCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: AdminSessionMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: AdminSessionMaxAggregateInputType
  }

  export type GetAdminSessionAggregateType<T extends AdminSessionAggregateArgs> = {
        [P in keyof T & keyof AggregateAdminSession]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateAdminSession[P]>
      : GetScalarType<T[P], AggregateAdminSession[P]>
  }




  export type AdminSessionGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: AdminSessionWhereInput
    orderBy?: AdminSessionOrderByWithAggregationInput | AdminSessionOrderByWithAggregationInput[]
    by: AdminSessionScalarFieldEnum[] | AdminSessionScalarFieldEnum
    having?: AdminSessionScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: AdminSessionCountAggregateInputType | true
    _min?: AdminSessionMinAggregateInputType
    _max?: AdminSessionMaxAggregateInputType
  }

  export type AdminSessionGroupByOutputType = {
    id: string
    token: string
    expiresAt: Date
    createdAt: Date
    _count: AdminSessionCountAggregateOutputType | null
    _min: AdminSessionMinAggregateOutputType | null
    _max: AdminSessionMaxAggregateOutputType | null
  }

  type GetAdminSessionGroupByPayload<T extends AdminSessionGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<AdminSessionGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof AdminSessionGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], AdminSessionGroupByOutputType[P]>
            : GetScalarType<T[P], AdminSessionGroupByOutputType[P]>
        }
      >
    >


  export type AdminSessionSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    token?: boolean
    expiresAt?: boolean
    createdAt?: boolean
  }, ExtArgs["result"]["adminSession"]>

  export type AdminSessionSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    token?: boolean
    expiresAt?: boolean
    createdAt?: boolean
  }, ExtArgs["result"]["adminSession"]>

  export type AdminSessionSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    token?: boolean
    expiresAt?: boolean
    createdAt?: boolean
  }, ExtArgs["result"]["adminSession"]>

  export type AdminSessionSelectScalar = {
    id?: boolean
    token?: boolean
    expiresAt?: boolean
    createdAt?: boolean
  }

  export type AdminSessionOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "token" | "expiresAt" | "createdAt", ExtArgs["result"]["adminSession"]>

  export type $AdminSessionPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "AdminSession"
    objects: {}
    scalars: $Extensions.GetPayloadResult<{
      id: string
      token: string
      expiresAt: Date
      createdAt: Date
    }, ExtArgs["result"]["adminSession"]>
    composites: {}
  }

  type AdminSessionGetPayload<S extends boolean | null | undefined | AdminSessionDefaultArgs> = $Result.GetResult<Prisma.$AdminSessionPayload, S>

  type AdminSessionCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<AdminSessionFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: AdminSessionCountAggregateInputType | true
    }

  export interface AdminSessionDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['AdminSession'], meta: { name: 'AdminSession' } }
    /**
     * Find zero or one AdminSession that matches the filter.
     * @param {AdminSessionFindUniqueArgs} args - Arguments to find a AdminSession
     * @example
     * // Get one AdminSession
     * const adminSession = await prisma.adminSession.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends AdminSessionFindUniqueArgs>(args: SelectSubset<T, AdminSessionFindUniqueArgs<ExtArgs>>): Prisma__AdminSessionClient<$Result.GetResult<Prisma.$AdminSessionPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one AdminSession that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {AdminSessionFindUniqueOrThrowArgs} args - Arguments to find a AdminSession
     * @example
     * // Get one AdminSession
     * const adminSession = await prisma.adminSession.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends AdminSessionFindUniqueOrThrowArgs>(args: SelectSubset<T, AdminSessionFindUniqueOrThrowArgs<ExtArgs>>): Prisma__AdminSessionClient<$Result.GetResult<Prisma.$AdminSessionPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first AdminSession that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AdminSessionFindFirstArgs} args - Arguments to find a AdminSession
     * @example
     * // Get one AdminSession
     * const adminSession = await prisma.adminSession.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends AdminSessionFindFirstArgs>(args?: SelectSubset<T, AdminSessionFindFirstArgs<ExtArgs>>): Prisma__AdminSessionClient<$Result.GetResult<Prisma.$AdminSessionPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first AdminSession that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AdminSessionFindFirstOrThrowArgs} args - Arguments to find a AdminSession
     * @example
     * // Get one AdminSession
     * const adminSession = await prisma.adminSession.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends AdminSessionFindFirstOrThrowArgs>(args?: SelectSubset<T, AdminSessionFindFirstOrThrowArgs<ExtArgs>>): Prisma__AdminSessionClient<$Result.GetResult<Prisma.$AdminSessionPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more AdminSessions that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AdminSessionFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all AdminSessions
     * const adminSessions = await prisma.adminSession.findMany()
     * 
     * // Get first 10 AdminSessions
     * const adminSessions = await prisma.adminSession.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const adminSessionWithIdOnly = await prisma.adminSession.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends AdminSessionFindManyArgs>(args?: SelectSubset<T, AdminSessionFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$AdminSessionPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a AdminSession.
     * @param {AdminSessionCreateArgs} args - Arguments to create a AdminSession.
     * @example
     * // Create one AdminSession
     * const AdminSession = await prisma.adminSession.create({
     *   data: {
     *     // ... data to create a AdminSession
     *   }
     * })
     * 
     */
    create<T extends AdminSessionCreateArgs>(args: SelectSubset<T, AdminSessionCreateArgs<ExtArgs>>): Prisma__AdminSessionClient<$Result.GetResult<Prisma.$AdminSessionPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many AdminSessions.
     * @param {AdminSessionCreateManyArgs} args - Arguments to create many AdminSessions.
     * @example
     * // Create many AdminSessions
     * const adminSession = await prisma.adminSession.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends AdminSessionCreateManyArgs>(args?: SelectSubset<T, AdminSessionCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many AdminSessions and returns the data saved in the database.
     * @param {AdminSessionCreateManyAndReturnArgs} args - Arguments to create many AdminSessions.
     * @example
     * // Create many AdminSessions
     * const adminSession = await prisma.adminSession.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many AdminSessions and only return the `id`
     * const adminSessionWithIdOnly = await prisma.adminSession.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends AdminSessionCreateManyAndReturnArgs>(args?: SelectSubset<T, AdminSessionCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$AdminSessionPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a AdminSession.
     * @param {AdminSessionDeleteArgs} args - Arguments to delete one AdminSession.
     * @example
     * // Delete one AdminSession
     * const AdminSession = await prisma.adminSession.delete({
     *   where: {
     *     // ... filter to delete one AdminSession
     *   }
     * })
     * 
     */
    delete<T extends AdminSessionDeleteArgs>(args: SelectSubset<T, AdminSessionDeleteArgs<ExtArgs>>): Prisma__AdminSessionClient<$Result.GetResult<Prisma.$AdminSessionPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one AdminSession.
     * @param {AdminSessionUpdateArgs} args - Arguments to update one AdminSession.
     * @example
     * // Update one AdminSession
     * const adminSession = await prisma.adminSession.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends AdminSessionUpdateArgs>(args: SelectSubset<T, AdminSessionUpdateArgs<ExtArgs>>): Prisma__AdminSessionClient<$Result.GetResult<Prisma.$AdminSessionPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more AdminSessions.
     * @param {AdminSessionDeleteManyArgs} args - Arguments to filter AdminSessions to delete.
     * @example
     * // Delete a few AdminSessions
     * const { count } = await prisma.adminSession.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends AdminSessionDeleteManyArgs>(args?: SelectSubset<T, AdminSessionDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more AdminSessions.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AdminSessionUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many AdminSessions
     * const adminSession = await prisma.adminSession.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends AdminSessionUpdateManyArgs>(args: SelectSubset<T, AdminSessionUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more AdminSessions and returns the data updated in the database.
     * @param {AdminSessionUpdateManyAndReturnArgs} args - Arguments to update many AdminSessions.
     * @example
     * // Update many AdminSessions
     * const adminSession = await prisma.adminSession.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more AdminSessions and only return the `id`
     * const adminSessionWithIdOnly = await prisma.adminSession.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends AdminSessionUpdateManyAndReturnArgs>(args: SelectSubset<T, AdminSessionUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$AdminSessionPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one AdminSession.
     * @param {AdminSessionUpsertArgs} args - Arguments to update or create a AdminSession.
     * @example
     * // Update or create a AdminSession
     * const adminSession = await prisma.adminSession.upsert({
     *   create: {
     *     // ... data to create a AdminSession
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the AdminSession we want to update
     *   }
     * })
     */
    upsert<T extends AdminSessionUpsertArgs>(args: SelectSubset<T, AdminSessionUpsertArgs<ExtArgs>>): Prisma__AdminSessionClient<$Result.GetResult<Prisma.$AdminSessionPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of AdminSessions.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AdminSessionCountArgs} args - Arguments to filter AdminSessions to count.
     * @example
     * // Count the number of AdminSessions
     * const count = await prisma.adminSession.count({
     *   where: {
     *     // ... the filter for the AdminSessions we want to count
     *   }
     * })
    **/
    count<T extends AdminSessionCountArgs>(
      args?: Subset<T, AdminSessionCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], AdminSessionCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a AdminSession.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AdminSessionAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends AdminSessionAggregateArgs>(args: Subset<T, AdminSessionAggregateArgs>): Prisma.PrismaPromise<GetAdminSessionAggregateType<T>>

    /**
     * Group by AdminSession.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AdminSessionGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends AdminSessionGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: AdminSessionGroupByArgs['orderBy'] }
        : { orderBy?: AdminSessionGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, AdminSessionGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetAdminSessionGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the AdminSession model
   */
  readonly fields: AdminSessionFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for AdminSession.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__AdminSessionClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the AdminSession model
   */
  interface AdminSessionFieldRefs {
    readonly id: FieldRef<"AdminSession", 'String'>
    readonly token: FieldRef<"AdminSession", 'String'>
    readonly expiresAt: FieldRef<"AdminSession", 'DateTime'>
    readonly createdAt: FieldRef<"AdminSession", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * AdminSession findUnique
   */
  export type AdminSessionFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AdminSession
     */
    select?: AdminSessionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AdminSession
     */
    omit?: AdminSessionOmit<ExtArgs> | null
    /**
     * Filter, which AdminSession to fetch.
     */
    where: AdminSessionWhereUniqueInput
  }

  /**
   * AdminSession findUniqueOrThrow
   */
  export type AdminSessionFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AdminSession
     */
    select?: AdminSessionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AdminSession
     */
    omit?: AdminSessionOmit<ExtArgs> | null
    /**
     * Filter, which AdminSession to fetch.
     */
    where: AdminSessionWhereUniqueInput
  }

  /**
   * AdminSession findFirst
   */
  export type AdminSessionFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AdminSession
     */
    select?: AdminSessionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AdminSession
     */
    omit?: AdminSessionOmit<ExtArgs> | null
    /**
     * Filter, which AdminSession to fetch.
     */
    where?: AdminSessionWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of AdminSessions to fetch.
     */
    orderBy?: AdminSessionOrderByWithRelationInput | AdminSessionOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for AdminSessions.
     */
    cursor?: AdminSessionWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` AdminSessions from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` AdminSessions.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of AdminSessions.
     */
    distinct?: AdminSessionScalarFieldEnum | AdminSessionScalarFieldEnum[]
  }

  /**
   * AdminSession findFirstOrThrow
   */
  export type AdminSessionFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AdminSession
     */
    select?: AdminSessionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AdminSession
     */
    omit?: AdminSessionOmit<ExtArgs> | null
    /**
     * Filter, which AdminSession to fetch.
     */
    where?: AdminSessionWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of AdminSessions to fetch.
     */
    orderBy?: AdminSessionOrderByWithRelationInput | AdminSessionOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for AdminSessions.
     */
    cursor?: AdminSessionWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` AdminSessions from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` AdminSessions.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of AdminSessions.
     */
    distinct?: AdminSessionScalarFieldEnum | AdminSessionScalarFieldEnum[]
  }

  /**
   * AdminSession findMany
   */
  export type AdminSessionFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AdminSession
     */
    select?: AdminSessionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AdminSession
     */
    omit?: AdminSessionOmit<ExtArgs> | null
    /**
     * Filter, which AdminSessions to fetch.
     */
    where?: AdminSessionWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of AdminSessions to fetch.
     */
    orderBy?: AdminSessionOrderByWithRelationInput | AdminSessionOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing AdminSessions.
     */
    cursor?: AdminSessionWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` AdminSessions from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` AdminSessions.
     */
    skip?: number
    distinct?: AdminSessionScalarFieldEnum | AdminSessionScalarFieldEnum[]
  }

  /**
   * AdminSession create
   */
  export type AdminSessionCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AdminSession
     */
    select?: AdminSessionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AdminSession
     */
    omit?: AdminSessionOmit<ExtArgs> | null
    /**
     * The data needed to create a AdminSession.
     */
    data: XOR<AdminSessionCreateInput, AdminSessionUncheckedCreateInput>
  }

  /**
   * AdminSession createMany
   */
  export type AdminSessionCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many AdminSessions.
     */
    data: AdminSessionCreateManyInput | AdminSessionCreateManyInput[]
  }

  /**
   * AdminSession createManyAndReturn
   */
  export type AdminSessionCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AdminSession
     */
    select?: AdminSessionSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the AdminSession
     */
    omit?: AdminSessionOmit<ExtArgs> | null
    /**
     * The data used to create many AdminSessions.
     */
    data: AdminSessionCreateManyInput | AdminSessionCreateManyInput[]
  }

  /**
   * AdminSession update
   */
  export type AdminSessionUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AdminSession
     */
    select?: AdminSessionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AdminSession
     */
    omit?: AdminSessionOmit<ExtArgs> | null
    /**
     * The data needed to update a AdminSession.
     */
    data: XOR<AdminSessionUpdateInput, AdminSessionUncheckedUpdateInput>
    /**
     * Choose, which AdminSession to update.
     */
    where: AdminSessionWhereUniqueInput
  }

  /**
   * AdminSession updateMany
   */
  export type AdminSessionUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update AdminSessions.
     */
    data: XOR<AdminSessionUpdateManyMutationInput, AdminSessionUncheckedUpdateManyInput>
    /**
     * Filter which AdminSessions to update
     */
    where?: AdminSessionWhereInput
    /**
     * Limit how many AdminSessions to update.
     */
    limit?: number
  }

  /**
   * AdminSession updateManyAndReturn
   */
  export type AdminSessionUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AdminSession
     */
    select?: AdminSessionSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the AdminSession
     */
    omit?: AdminSessionOmit<ExtArgs> | null
    /**
     * The data used to update AdminSessions.
     */
    data: XOR<AdminSessionUpdateManyMutationInput, AdminSessionUncheckedUpdateManyInput>
    /**
     * Filter which AdminSessions to update
     */
    where?: AdminSessionWhereInput
    /**
     * Limit how many AdminSessions to update.
     */
    limit?: number
  }

  /**
   * AdminSession upsert
   */
  export type AdminSessionUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AdminSession
     */
    select?: AdminSessionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AdminSession
     */
    omit?: AdminSessionOmit<ExtArgs> | null
    /**
     * The filter to search for the AdminSession to update in case it exists.
     */
    where: AdminSessionWhereUniqueInput
    /**
     * In case the AdminSession found by the `where` argument doesn't exist, create a new AdminSession with this data.
     */
    create: XOR<AdminSessionCreateInput, AdminSessionUncheckedCreateInput>
    /**
     * In case the AdminSession was found with the provided `where` argument, update it with this data.
     */
    update: XOR<AdminSessionUpdateInput, AdminSessionUncheckedUpdateInput>
  }

  /**
   * AdminSession delete
   */
  export type AdminSessionDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AdminSession
     */
    select?: AdminSessionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AdminSession
     */
    omit?: AdminSessionOmit<ExtArgs> | null
    /**
     * Filter which AdminSession to delete.
     */
    where: AdminSessionWhereUniqueInput
  }

  /**
   * AdminSession deleteMany
   */
  export type AdminSessionDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which AdminSessions to delete
     */
    where?: AdminSessionWhereInput
    /**
     * Limit how many AdminSessions to delete.
     */
    limit?: number
  }

  /**
   * AdminSession without action
   */
  export type AdminSessionDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AdminSession
     */
    select?: AdminSessionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AdminSession
     */
    omit?: AdminSessionOmit<ExtArgs> | null
  }


  /**
   * Model PlatformTenant
   */

  export type AggregatePlatformTenant = {
    _count: PlatformTenantCountAggregateOutputType | null
    _min: PlatformTenantMinAggregateOutputType | null
    _max: PlatformTenantMaxAggregateOutputType | null
  }

  export type PlatformTenantMinAggregateOutputType = {
    id: string | null
    name: string | null
    slug: string | null
    atsOrgId: string | null
    hrmsCompanyId: string | null
    ownerUserId: string | null
    isSuspended: boolean | null
    suspendedAt: Date | null
    atsPlan: string | null
    hrmsPlan: string | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type PlatformTenantMaxAggregateOutputType = {
    id: string | null
    name: string | null
    slug: string | null
    atsOrgId: string | null
    hrmsCompanyId: string | null
    ownerUserId: string | null
    isSuspended: boolean | null
    suspendedAt: Date | null
    atsPlan: string | null
    hrmsPlan: string | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type PlatformTenantCountAggregateOutputType = {
    id: number
    name: number
    slug: number
    atsOrgId: number
    hrmsCompanyId: number
    ownerUserId: number
    isSuspended: number
    suspendedAt: number
    atsPlan: number
    hrmsPlan: number
    createdAt: number
    updatedAt: number
    _all: number
  }


  export type PlatformTenantMinAggregateInputType = {
    id?: true
    name?: true
    slug?: true
    atsOrgId?: true
    hrmsCompanyId?: true
    ownerUserId?: true
    isSuspended?: true
    suspendedAt?: true
    atsPlan?: true
    hrmsPlan?: true
    createdAt?: true
    updatedAt?: true
  }

  export type PlatformTenantMaxAggregateInputType = {
    id?: true
    name?: true
    slug?: true
    atsOrgId?: true
    hrmsCompanyId?: true
    ownerUserId?: true
    isSuspended?: true
    suspendedAt?: true
    atsPlan?: true
    hrmsPlan?: true
    createdAt?: true
    updatedAt?: true
  }

  export type PlatformTenantCountAggregateInputType = {
    id?: true
    name?: true
    slug?: true
    atsOrgId?: true
    hrmsCompanyId?: true
    ownerUserId?: true
    isSuspended?: true
    suspendedAt?: true
    atsPlan?: true
    hrmsPlan?: true
    createdAt?: true
    updatedAt?: true
    _all?: true
  }

  export type PlatformTenantAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which PlatformTenant to aggregate.
     */
    where?: PlatformTenantWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PlatformTenants to fetch.
     */
    orderBy?: PlatformTenantOrderByWithRelationInput | PlatformTenantOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: PlatformTenantWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PlatformTenants from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PlatformTenants.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned PlatformTenants
    **/
    _count?: true | PlatformTenantCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: PlatformTenantMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: PlatformTenantMaxAggregateInputType
  }

  export type GetPlatformTenantAggregateType<T extends PlatformTenantAggregateArgs> = {
        [P in keyof T & keyof AggregatePlatformTenant]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregatePlatformTenant[P]>
      : GetScalarType<T[P], AggregatePlatformTenant[P]>
  }




  export type PlatformTenantGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: PlatformTenantWhereInput
    orderBy?: PlatformTenantOrderByWithAggregationInput | PlatformTenantOrderByWithAggregationInput[]
    by: PlatformTenantScalarFieldEnum[] | PlatformTenantScalarFieldEnum
    having?: PlatformTenantScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: PlatformTenantCountAggregateInputType | true
    _min?: PlatformTenantMinAggregateInputType
    _max?: PlatformTenantMaxAggregateInputType
  }

  export type PlatformTenantGroupByOutputType = {
    id: string
    name: string
    slug: string
    atsOrgId: string | null
    hrmsCompanyId: string | null
    ownerUserId: string | null
    isSuspended: boolean
    suspendedAt: Date | null
    atsPlan: string
    hrmsPlan: string
    createdAt: Date
    updatedAt: Date
    _count: PlatformTenantCountAggregateOutputType | null
    _min: PlatformTenantMinAggregateOutputType | null
    _max: PlatformTenantMaxAggregateOutputType | null
  }

  type GetPlatformTenantGroupByPayload<T extends PlatformTenantGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<PlatformTenantGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof PlatformTenantGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], PlatformTenantGroupByOutputType[P]>
            : GetScalarType<T[P], PlatformTenantGroupByOutputType[P]>
        }
      >
    >


  export type PlatformTenantSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    name?: boolean
    slug?: boolean
    atsOrgId?: boolean
    hrmsCompanyId?: boolean
    ownerUserId?: boolean
    isSuspended?: boolean
    suspendedAt?: boolean
    atsPlan?: boolean
    hrmsPlan?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    users?: boolean | PlatformTenant$usersArgs<ExtArgs>
    integrations?: boolean | PlatformTenant$integrationsArgs<ExtArgs>
    ssoConfig?: boolean | PlatformTenant$ssoConfigArgs<ExtArgs>
    dataResidency?: boolean | PlatformTenant$dataResidencyArgs<ExtArgs>
    ipAllowlist?: boolean | PlatformTenant$ipAllowlistArgs<ExtArgs>
    _count?: boolean | PlatformTenantCountOutputTypeDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["platformTenant"]>

  export type PlatformTenantSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    name?: boolean
    slug?: boolean
    atsOrgId?: boolean
    hrmsCompanyId?: boolean
    ownerUserId?: boolean
    isSuspended?: boolean
    suspendedAt?: boolean
    atsPlan?: boolean
    hrmsPlan?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }, ExtArgs["result"]["platformTenant"]>

  export type PlatformTenantSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    name?: boolean
    slug?: boolean
    atsOrgId?: boolean
    hrmsCompanyId?: boolean
    ownerUserId?: boolean
    isSuspended?: boolean
    suspendedAt?: boolean
    atsPlan?: boolean
    hrmsPlan?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }, ExtArgs["result"]["platformTenant"]>

  export type PlatformTenantSelectScalar = {
    id?: boolean
    name?: boolean
    slug?: boolean
    atsOrgId?: boolean
    hrmsCompanyId?: boolean
    ownerUserId?: boolean
    isSuspended?: boolean
    suspendedAt?: boolean
    atsPlan?: boolean
    hrmsPlan?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }

  export type PlatformTenantOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "name" | "slug" | "atsOrgId" | "hrmsCompanyId" | "ownerUserId" | "isSuspended" | "suspendedAt" | "atsPlan" | "hrmsPlan" | "createdAt" | "updatedAt", ExtArgs["result"]["platformTenant"]>
  export type PlatformTenantInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    users?: boolean | PlatformTenant$usersArgs<ExtArgs>
    integrations?: boolean | PlatformTenant$integrationsArgs<ExtArgs>
    ssoConfig?: boolean | PlatformTenant$ssoConfigArgs<ExtArgs>
    dataResidency?: boolean | PlatformTenant$dataResidencyArgs<ExtArgs>
    ipAllowlist?: boolean | PlatformTenant$ipAllowlistArgs<ExtArgs>
    _count?: boolean | PlatformTenantCountOutputTypeDefaultArgs<ExtArgs>
  }
  export type PlatformTenantIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {}
  export type PlatformTenantIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {}

  export type $PlatformTenantPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "PlatformTenant"
    objects: {
      users: Prisma.$PlatformUserPayload<ExtArgs>[]
      integrations: Prisma.$PlatformIntegrationConnectionPayload<ExtArgs>[]
      ssoConfig: Prisma.$PlatformSsoConfigPayload<ExtArgs> | null
      dataResidency: Prisma.$PlatformDataResidencyPayload<ExtArgs> | null
      ipAllowlist: Prisma.$PlatformIpAllowlistPayload<ExtArgs>[]
    }
    scalars: $Extensions.GetPayloadResult<{
      id: string
      name: string
      slug: string
      atsOrgId: string | null
      hrmsCompanyId: string | null
      ownerUserId: string | null
      isSuspended: boolean
      suspendedAt: Date | null
      atsPlan: string
      hrmsPlan: string
      createdAt: Date
      updatedAt: Date
    }, ExtArgs["result"]["platformTenant"]>
    composites: {}
  }

  type PlatformTenantGetPayload<S extends boolean | null | undefined | PlatformTenantDefaultArgs> = $Result.GetResult<Prisma.$PlatformTenantPayload, S>

  type PlatformTenantCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<PlatformTenantFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: PlatformTenantCountAggregateInputType | true
    }

  export interface PlatformTenantDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['PlatformTenant'], meta: { name: 'PlatformTenant' } }
    /**
     * Find zero or one PlatformTenant that matches the filter.
     * @param {PlatformTenantFindUniqueArgs} args - Arguments to find a PlatformTenant
     * @example
     * // Get one PlatformTenant
     * const platformTenant = await prisma.platformTenant.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends PlatformTenantFindUniqueArgs>(args: SelectSubset<T, PlatformTenantFindUniqueArgs<ExtArgs>>): Prisma__PlatformTenantClient<$Result.GetResult<Prisma.$PlatformTenantPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one PlatformTenant that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {PlatformTenantFindUniqueOrThrowArgs} args - Arguments to find a PlatformTenant
     * @example
     * // Get one PlatformTenant
     * const platformTenant = await prisma.platformTenant.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends PlatformTenantFindUniqueOrThrowArgs>(args: SelectSubset<T, PlatformTenantFindUniqueOrThrowArgs<ExtArgs>>): Prisma__PlatformTenantClient<$Result.GetResult<Prisma.$PlatformTenantPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first PlatformTenant that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformTenantFindFirstArgs} args - Arguments to find a PlatformTenant
     * @example
     * // Get one PlatformTenant
     * const platformTenant = await prisma.platformTenant.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends PlatformTenantFindFirstArgs>(args?: SelectSubset<T, PlatformTenantFindFirstArgs<ExtArgs>>): Prisma__PlatformTenantClient<$Result.GetResult<Prisma.$PlatformTenantPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first PlatformTenant that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformTenantFindFirstOrThrowArgs} args - Arguments to find a PlatformTenant
     * @example
     * // Get one PlatformTenant
     * const platformTenant = await prisma.platformTenant.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends PlatformTenantFindFirstOrThrowArgs>(args?: SelectSubset<T, PlatformTenantFindFirstOrThrowArgs<ExtArgs>>): Prisma__PlatformTenantClient<$Result.GetResult<Prisma.$PlatformTenantPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more PlatformTenants that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformTenantFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all PlatformTenants
     * const platformTenants = await prisma.platformTenant.findMany()
     * 
     * // Get first 10 PlatformTenants
     * const platformTenants = await prisma.platformTenant.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const platformTenantWithIdOnly = await prisma.platformTenant.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends PlatformTenantFindManyArgs>(args?: SelectSubset<T, PlatformTenantFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PlatformTenantPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a PlatformTenant.
     * @param {PlatformTenantCreateArgs} args - Arguments to create a PlatformTenant.
     * @example
     * // Create one PlatformTenant
     * const PlatformTenant = await prisma.platformTenant.create({
     *   data: {
     *     // ... data to create a PlatformTenant
     *   }
     * })
     * 
     */
    create<T extends PlatformTenantCreateArgs>(args: SelectSubset<T, PlatformTenantCreateArgs<ExtArgs>>): Prisma__PlatformTenantClient<$Result.GetResult<Prisma.$PlatformTenantPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many PlatformTenants.
     * @param {PlatformTenantCreateManyArgs} args - Arguments to create many PlatformTenants.
     * @example
     * // Create many PlatformTenants
     * const platformTenant = await prisma.platformTenant.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends PlatformTenantCreateManyArgs>(args?: SelectSubset<T, PlatformTenantCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many PlatformTenants and returns the data saved in the database.
     * @param {PlatformTenantCreateManyAndReturnArgs} args - Arguments to create many PlatformTenants.
     * @example
     * // Create many PlatformTenants
     * const platformTenant = await prisma.platformTenant.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many PlatformTenants and only return the `id`
     * const platformTenantWithIdOnly = await prisma.platformTenant.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends PlatformTenantCreateManyAndReturnArgs>(args?: SelectSubset<T, PlatformTenantCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PlatformTenantPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a PlatformTenant.
     * @param {PlatformTenantDeleteArgs} args - Arguments to delete one PlatformTenant.
     * @example
     * // Delete one PlatformTenant
     * const PlatformTenant = await prisma.platformTenant.delete({
     *   where: {
     *     // ... filter to delete one PlatformTenant
     *   }
     * })
     * 
     */
    delete<T extends PlatformTenantDeleteArgs>(args: SelectSubset<T, PlatformTenantDeleteArgs<ExtArgs>>): Prisma__PlatformTenantClient<$Result.GetResult<Prisma.$PlatformTenantPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one PlatformTenant.
     * @param {PlatformTenantUpdateArgs} args - Arguments to update one PlatformTenant.
     * @example
     * // Update one PlatformTenant
     * const platformTenant = await prisma.platformTenant.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends PlatformTenantUpdateArgs>(args: SelectSubset<T, PlatformTenantUpdateArgs<ExtArgs>>): Prisma__PlatformTenantClient<$Result.GetResult<Prisma.$PlatformTenantPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more PlatformTenants.
     * @param {PlatformTenantDeleteManyArgs} args - Arguments to filter PlatformTenants to delete.
     * @example
     * // Delete a few PlatformTenants
     * const { count } = await prisma.platformTenant.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends PlatformTenantDeleteManyArgs>(args?: SelectSubset<T, PlatformTenantDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more PlatformTenants.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformTenantUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many PlatformTenants
     * const platformTenant = await prisma.platformTenant.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends PlatformTenantUpdateManyArgs>(args: SelectSubset<T, PlatformTenantUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more PlatformTenants and returns the data updated in the database.
     * @param {PlatformTenantUpdateManyAndReturnArgs} args - Arguments to update many PlatformTenants.
     * @example
     * // Update many PlatformTenants
     * const platformTenant = await prisma.platformTenant.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more PlatformTenants and only return the `id`
     * const platformTenantWithIdOnly = await prisma.platformTenant.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends PlatformTenantUpdateManyAndReturnArgs>(args: SelectSubset<T, PlatformTenantUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PlatformTenantPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one PlatformTenant.
     * @param {PlatformTenantUpsertArgs} args - Arguments to update or create a PlatformTenant.
     * @example
     * // Update or create a PlatformTenant
     * const platformTenant = await prisma.platformTenant.upsert({
     *   create: {
     *     // ... data to create a PlatformTenant
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the PlatformTenant we want to update
     *   }
     * })
     */
    upsert<T extends PlatformTenantUpsertArgs>(args: SelectSubset<T, PlatformTenantUpsertArgs<ExtArgs>>): Prisma__PlatformTenantClient<$Result.GetResult<Prisma.$PlatformTenantPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of PlatformTenants.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformTenantCountArgs} args - Arguments to filter PlatformTenants to count.
     * @example
     * // Count the number of PlatformTenants
     * const count = await prisma.platformTenant.count({
     *   where: {
     *     // ... the filter for the PlatformTenants we want to count
     *   }
     * })
    **/
    count<T extends PlatformTenantCountArgs>(
      args?: Subset<T, PlatformTenantCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], PlatformTenantCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a PlatformTenant.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformTenantAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends PlatformTenantAggregateArgs>(args: Subset<T, PlatformTenantAggregateArgs>): Prisma.PrismaPromise<GetPlatformTenantAggregateType<T>>

    /**
     * Group by PlatformTenant.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformTenantGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends PlatformTenantGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: PlatformTenantGroupByArgs['orderBy'] }
        : { orderBy?: PlatformTenantGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, PlatformTenantGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetPlatformTenantGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the PlatformTenant model
   */
  readonly fields: PlatformTenantFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for PlatformTenant.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__PlatformTenantClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    users<T extends PlatformTenant$usersArgs<ExtArgs> = {}>(args?: Subset<T, PlatformTenant$usersArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PlatformUserPayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>
    integrations<T extends PlatformTenant$integrationsArgs<ExtArgs> = {}>(args?: Subset<T, PlatformTenant$integrationsArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PlatformIntegrationConnectionPayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>
    ssoConfig<T extends PlatformTenant$ssoConfigArgs<ExtArgs> = {}>(args?: Subset<T, PlatformTenant$ssoConfigArgs<ExtArgs>>): Prisma__PlatformSsoConfigClient<$Result.GetResult<Prisma.$PlatformSsoConfigPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>
    dataResidency<T extends PlatformTenant$dataResidencyArgs<ExtArgs> = {}>(args?: Subset<T, PlatformTenant$dataResidencyArgs<ExtArgs>>): Prisma__PlatformDataResidencyClient<$Result.GetResult<Prisma.$PlatformDataResidencyPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>
    ipAllowlist<T extends PlatformTenant$ipAllowlistArgs<ExtArgs> = {}>(args?: Subset<T, PlatformTenant$ipAllowlistArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PlatformIpAllowlistPayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the PlatformTenant model
   */
  interface PlatformTenantFieldRefs {
    readonly id: FieldRef<"PlatformTenant", 'String'>
    readonly name: FieldRef<"PlatformTenant", 'String'>
    readonly slug: FieldRef<"PlatformTenant", 'String'>
    readonly atsOrgId: FieldRef<"PlatformTenant", 'String'>
    readonly hrmsCompanyId: FieldRef<"PlatformTenant", 'String'>
    readonly ownerUserId: FieldRef<"PlatformTenant", 'String'>
    readonly isSuspended: FieldRef<"PlatformTenant", 'Boolean'>
    readonly suspendedAt: FieldRef<"PlatformTenant", 'DateTime'>
    readonly atsPlan: FieldRef<"PlatformTenant", 'String'>
    readonly hrmsPlan: FieldRef<"PlatformTenant", 'String'>
    readonly createdAt: FieldRef<"PlatformTenant", 'DateTime'>
    readonly updatedAt: FieldRef<"PlatformTenant", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * PlatformTenant findUnique
   */
  export type PlatformTenantFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformTenant
     */
    select?: PlatformTenantSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformTenant
     */
    omit?: PlatformTenantOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformTenantInclude<ExtArgs> | null
    /**
     * Filter, which PlatformTenant to fetch.
     */
    where: PlatformTenantWhereUniqueInput
  }

  /**
   * PlatformTenant findUniqueOrThrow
   */
  export type PlatformTenantFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformTenant
     */
    select?: PlatformTenantSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformTenant
     */
    omit?: PlatformTenantOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformTenantInclude<ExtArgs> | null
    /**
     * Filter, which PlatformTenant to fetch.
     */
    where: PlatformTenantWhereUniqueInput
  }

  /**
   * PlatformTenant findFirst
   */
  export type PlatformTenantFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformTenant
     */
    select?: PlatformTenantSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformTenant
     */
    omit?: PlatformTenantOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformTenantInclude<ExtArgs> | null
    /**
     * Filter, which PlatformTenant to fetch.
     */
    where?: PlatformTenantWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PlatformTenants to fetch.
     */
    orderBy?: PlatformTenantOrderByWithRelationInput | PlatformTenantOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for PlatformTenants.
     */
    cursor?: PlatformTenantWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PlatformTenants from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PlatformTenants.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of PlatformTenants.
     */
    distinct?: PlatformTenantScalarFieldEnum | PlatformTenantScalarFieldEnum[]
  }

  /**
   * PlatformTenant findFirstOrThrow
   */
  export type PlatformTenantFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformTenant
     */
    select?: PlatformTenantSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformTenant
     */
    omit?: PlatformTenantOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformTenantInclude<ExtArgs> | null
    /**
     * Filter, which PlatformTenant to fetch.
     */
    where?: PlatformTenantWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PlatformTenants to fetch.
     */
    orderBy?: PlatformTenantOrderByWithRelationInput | PlatformTenantOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for PlatformTenants.
     */
    cursor?: PlatformTenantWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PlatformTenants from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PlatformTenants.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of PlatformTenants.
     */
    distinct?: PlatformTenantScalarFieldEnum | PlatformTenantScalarFieldEnum[]
  }

  /**
   * PlatformTenant findMany
   */
  export type PlatformTenantFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformTenant
     */
    select?: PlatformTenantSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformTenant
     */
    omit?: PlatformTenantOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformTenantInclude<ExtArgs> | null
    /**
     * Filter, which PlatformTenants to fetch.
     */
    where?: PlatformTenantWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PlatformTenants to fetch.
     */
    orderBy?: PlatformTenantOrderByWithRelationInput | PlatformTenantOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing PlatformTenants.
     */
    cursor?: PlatformTenantWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PlatformTenants from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PlatformTenants.
     */
    skip?: number
    distinct?: PlatformTenantScalarFieldEnum | PlatformTenantScalarFieldEnum[]
  }

  /**
   * PlatformTenant create
   */
  export type PlatformTenantCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformTenant
     */
    select?: PlatformTenantSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformTenant
     */
    omit?: PlatformTenantOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformTenantInclude<ExtArgs> | null
    /**
     * The data needed to create a PlatformTenant.
     */
    data: XOR<PlatformTenantCreateInput, PlatformTenantUncheckedCreateInput>
  }

  /**
   * PlatformTenant createMany
   */
  export type PlatformTenantCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many PlatformTenants.
     */
    data: PlatformTenantCreateManyInput | PlatformTenantCreateManyInput[]
  }

  /**
   * PlatformTenant createManyAndReturn
   */
  export type PlatformTenantCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformTenant
     */
    select?: PlatformTenantSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformTenant
     */
    omit?: PlatformTenantOmit<ExtArgs> | null
    /**
     * The data used to create many PlatformTenants.
     */
    data: PlatformTenantCreateManyInput | PlatformTenantCreateManyInput[]
  }

  /**
   * PlatformTenant update
   */
  export type PlatformTenantUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformTenant
     */
    select?: PlatformTenantSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformTenant
     */
    omit?: PlatformTenantOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformTenantInclude<ExtArgs> | null
    /**
     * The data needed to update a PlatformTenant.
     */
    data: XOR<PlatformTenantUpdateInput, PlatformTenantUncheckedUpdateInput>
    /**
     * Choose, which PlatformTenant to update.
     */
    where: PlatformTenantWhereUniqueInput
  }

  /**
   * PlatformTenant updateMany
   */
  export type PlatformTenantUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update PlatformTenants.
     */
    data: XOR<PlatformTenantUpdateManyMutationInput, PlatformTenantUncheckedUpdateManyInput>
    /**
     * Filter which PlatformTenants to update
     */
    where?: PlatformTenantWhereInput
    /**
     * Limit how many PlatformTenants to update.
     */
    limit?: number
  }

  /**
   * PlatformTenant updateManyAndReturn
   */
  export type PlatformTenantUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformTenant
     */
    select?: PlatformTenantSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformTenant
     */
    omit?: PlatformTenantOmit<ExtArgs> | null
    /**
     * The data used to update PlatformTenants.
     */
    data: XOR<PlatformTenantUpdateManyMutationInput, PlatformTenantUncheckedUpdateManyInput>
    /**
     * Filter which PlatformTenants to update
     */
    where?: PlatformTenantWhereInput
    /**
     * Limit how many PlatformTenants to update.
     */
    limit?: number
  }

  /**
   * PlatformTenant upsert
   */
  export type PlatformTenantUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformTenant
     */
    select?: PlatformTenantSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformTenant
     */
    omit?: PlatformTenantOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformTenantInclude<ExtArgs> | null
    /**
     * The filter to search for the PlatformTenant to update in case it exists.
     */
    where: PlatformTenantWhereUniqueInput
    /**
     * In case the PlatformTenant found by the `where` argument doesn't exist, create a new PlatformTenant with this data.
     */
    create: XOR<PlatformTenantCreateInput, PlatformTenantUncheckedCreateInput>
    /**
     * In case the PlatformTenant was found with the provided `where` argument, update it with this data.
     */
    update: XOR<PlatformTenantUpdateInput, PlatformTenantUncheckedUpdateInput>
  }

  /**
   * PlatformTenant delete
   */
  export type PlatformTenantDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformTenant
     */
    select?: PlatformTenantSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformTenant
     */
    omit?: PlatformTenantOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformTenantInclude<ExtArgs> | null
    /**
     * Filter which PlatformTenant to delete.
     */
    where: PlatformTenantWhereUniqueInput
  }

  /**
   * PlatformTenant deleteMany
   */
  export type PlatformTenantDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which PlatformTenants to delete
     */
    where?: PlatformTenantWhereInput
    /**
     * Limit how many PlatformTenants to delete.
     */
    limit?: number
  }

  /**
   * PlatformTenant.users
   */
  export type PlatformTenant$usersArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformUser
     */
    select?: PlatformUserSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformUser
     */
    omit?: PlatformUserOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformUserInclude<ExtArgs> | null
    where?: PlatformUserWhereInput
    orderBy?: PlatformUserOrderByWithRelationInput | PlatformUserOrderByWithRelationInput[]
    cursor?: PlatformUserWhereUniqueInput
    take?: number
    skip?: number
    distinct?: PlatformUserScalarFieldEnum | PlatformUserScalarFieldEnum[]
  }

  /**
   * PlatformTenant.integrations
   */
  export type PlatformTenant$integrationsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformIntegrationConnection
     */
    select?: PlatformIntegrationConnectionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformIntegrationConnection
     */
    omit?: PlatformIntegrationConnectionOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformIntegrationConnectionInclude<ExtArgs> | null
    where?: PlatformIntegrationConnectionWhereInput
    orderBy?: PlatformIntegrationConnectionOrderByWithRelationInput | PlatformIntegrationConnectionOrderByWithRelationInput[]
    cursor?: PlatformIntegrationConnectionWhereUniqueInput
    take?: number
    skip?: number
    distinct?: PlatformIntegrationConnectionScalarFieldEnum | PlatformIntegrationConnectionScalarFieldEnum[]
  }

  /**
   * PlatformTenant.ssoConfig
   */
  export type PlatformTenant$ssoConfigArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformSsoConfig
     */
    select?: PlatformSsoConfigSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformSsoConfig
     */
    omit?: PlatformSsoConfigOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformSsoConfigInclude<ExtArgs> | null
    where?: PlatformSsoConfigWhereInput
  }

  /**
   * PlatformTenant.dataResidency
   */
  export type PlatformTenant$dataResidencyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformDataResidency
     */
    select?: PlatformDataResidencySelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformDataResidency
     */
    omit?: PlatformDataResidencyOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformDataResidencyInclude<ExtArgs> | null
    where?: PlatformDataResidencyWhereInput
  }

  /**
   * PlatformTenant.ipAllowlist
   */
  export type PlatformTenant$ipAllowlistArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformIpAllowlist
     */
    select?: PlatformIpAllowlistSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformIpAllowlist
     */
    omit?: PlatformIpAllowlistOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformIpAllowlistInclude<ExtArgs> | null
    where?: PlatformIpAllowlistWhereInput
    orderBy?: PlatformIpAllowlistOrderByWithRelationInput | PlatformIpAllowlistOrderByWithRelationInput[]
    cursor?: PlatformIpAllowlistWhereUniqueInput
    take?: number
    skip?: number
    distinct?: PlatformIpAllowlistScalarFieldEnum | PlatformIpAllowlistScalarFieldEnum[]
  }

  /**
   * PlatformTenant without action
   */
  export type PlatformTenantDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformTenant
     */
    select?: PlatformTenantSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformTenant
     */
    omit?: PlatformTenantOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformTenantInclude<ExtArgs> | null
  }


  /**
   * Model PlatformIntegrationConnection
   */

  export type AggregatePlatformIntegrationConnection = {
    _count: PlatformIntegrationConnectionCountAggregateOutputType | null
    _min: PlatformIntegrationConnectionMinAggregateOutputType | null
    _max: PlatformIntegrationConnectionMaxAggregateOutputType | null
  }

  export type PlatformIntegrationConnectionMinAggregateOutputType = {
    id: string | null
    platformTenantId: string | null
    provider: string | null
    app: string | null
    status: string | null
    enabled: boolean | null
    hasToken: boolean | null
    externalId: string | null
    lastSyncedAt: Date | null
    lastError: string | null
    metadataJson: string | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type PlatformIntegrationConnectionMaxAggregateOutputType = {
    id: string | null
    platformTenantId: string | null
    provider: string | null
    app: string | null
    status: string | null
    enabled: boolean | null
    hasToken: boolean | null
    externalId: string | null
    lastSyncedAt: Date | null
    lastError: string | null
    metadataJson: string | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type PlatformIntegrationConnectionCountAggregateOutputType = {
    id: number
    platformTenantId: number
    provider: number
    app: number
    status: number
    enabled: number
    hasToken: number
    externalId: number
    lastSyncedAt: number
    lastError: number
    metadataJson: number
    createdAt: number
    updatedAt: number
    _all: number
  }


  export type PlatformIntegrationConnectionMinAggregateInputType = {
    id?: true
    platformTenantId?: true
    provider?: true
    app?: true
    status?: true
    enabled?: true
    hasToken?: true
    externalId?: true
    lastSyncedAt?: true
    lastError?: true
    metadataJson?: true
    createdAt?: true
    updatedAt?: true
  }

  export type PlatformIntegrationConnectionMaxAggregateInputType = {
    id?: true
    platformTenantId?: true
    provider?: true
    app?: true
    status?: true
    enabled?: true
    hasToken?: true
    externalId?: true
    lastSyncedAt?: true
    lastError?: true
    metadataJson?: true
    createdAt?: true
    updatedAt?: true
  }

  export type PlatformIntegrationConnectionCountAggregateInputType = {
    id?: true
    platformTenantId?: true
    provider?: true
    app?: true
    status?: true
    enabled?: true
    hasToken?: true
    externalId?: true
    lastSyncedAt?: true
    lastError?: true
    metadataJson?: true
    createdAt?: true
    updatedAt?: true
    _all?: true
  }

  export type PlatformIntegrationConnectionAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which PlatformIntegrationConnection to aggregate.
     */
    where?: PlatformIntegrationConnectionWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PlatformIntegrationConnections to fetch.
     */
    orderBy?: PlatformIntegrationConnectionOrderByWithRelationInput | PlatformIntegrationConnectionOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: PlatformIntegrationConnectionWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PlatformIntegrationConnections from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PlatformIntegrationConnections.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned PlatformIntegrationConnections
    **/
    _count?: true | PlatformIntegrationConnectionCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: PlatformIntegrationConnectionMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: PlatformIntegrationConnectionMaxAggregateInputType
  }

  export type GetPlatformIntegrationConnectionAggregateType<T extends PlatformIntegrationConnectionAggregateArgs> = {
        [P in keyof T & keyof AggregatePlatformIntegrationConnection]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregatePlatformIntegrationConnection[P]>
      : GetScalarType<T[P], AggregatePlatformIntegrationConnection[P]>
  }




  export type PlatformIntegrationConnectionGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: PlatformIntegrationConnectionWhereInput
    orderBy?: PlatformIntegrationConnectionOrderByWithAggregationInput | PlatformIntegrationConnectionOrderByWithAggregationInput[]
    by: PlatformIntegrationConnectionScalarFieldEnum[] | PlatformIntegrationConnectionScalarFieldEnum
    having?: PlatformIntegrationConnectionScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: PlatformIntegrationConnectionCountAggregateInputType | true
    _min?: PlatformIntegrationConnectionMinAggregateInputType
    _max?: PlatformIntegrationConnectionMaxAggregateInputType
  }

  export type PlatformIntegrationConnectionGroupByOutputType = {
    id: string
    platformTenantId: string
    provider: string
    app: string
    status: string
    enabled: boolean
    hasToken: boolean
    externalId: string | null
    lastSyncedAt: Date | null
    lastError: string | null
    metadataJson: string | null
    createdAt: Date
    updatedAt: Date
    _count: PlatformIntegrationConnectionCountAggregateOutputType | null
    _min: PlatformIntegrationConnectionMinAggregateOutputType | null
    _max: PlatformIntegrationConnectionMaxAggregateOutputType | null
  }

  type GetPlatformIntegrationConnectionGroupByPayload<T extends PlatformIntegrationConnectionGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<PlatformIntegrationConnectionGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof PlatformIntegrationConnectionGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], PlatformIntegrationConnectionGroupByOutputType[P]>
            : GetScalarType<T[P], PlatformIntegrationConnectionGroupByOutputType[P]>
        }
      >
    >


  export type PlatformIntegrationConnectionSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    platformTenantId?: boolean
    provider?: boolean
    app?: boolean
    status?: boolean
    enabled?: boolean
    hasToken?: boolean
    externalId?: boolean
    lastSyncedAt?: boolean
    lastError?: boolean
    metadataJson?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    platformTenant?: boolean | PlatformTenantDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["platformIntegrationConnection"]>

  export type PlatformIntegrationConnectionSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    platformTenantId?: boolean
    provider?: boolean
    app?: boolean
    status?: boolean
    enabled?: boolean
    hasToken?: boolean
    externalId?: boolean
    lastSyncedAt?: boolean
    lastError?: boolean
    metadataJson?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    platformTenant?: boolean | PlatformTenantDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["platformIntegrationConnection"]>

  export type PlatformIntegrationConnectionSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    platformTenantId?: boolean
    provider?: boolean
    app?: boolean
    status?: boolean
    enabled?: boolean
    hasToken?: boolean
    externalId?: boolean
    lastSyncedAt?: boolean
    lastError?: boolean
    metadataJson?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    platformTenant?: boolean | PlatformTenantDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["platformIntegrationConnection"]>

  export type PlatformIntegrationConnectionSelectScalar = {
    id?: boolean
    platformTenantId?: boolean
    provider?: boolean
    app?: boolean
    status?: boolean
    enabled?: boolean
    hasToken?: boolean
    externalId?: boolean
    lastSyncedAt?: boolean
    lastError?: boolean
    metadataJson?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }

  export type PlatformIntegrationConnectionOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "platformTenantId" | "provider" | "app" | "status" | "enabled" | "hasToken" | "externalId" | "lastSyncedAt" | "lastError" | "metadataJson" | "createdAt" | "updatedAt", ExtArgs["result"]["platformIntegrationConnection"]>
  export type PlatformIntegrationConnectionInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    platformTenant?: boolean | PlatformTenantDefaultArgs<ExtArgs>
  }
  export type PlatformIntegrationConnectionIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    platformTenant?: boolean | PlatformTenantDefaultArgs<ExtArgs>
  }
  export type PlatformIntegrationConnectionIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    platformTenant?: boolean | PlatformTenantDefaultArgs<ExtArgs>
  }

  export type $PlatformIntegrationConnectionPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "PlatformIntegrationConnection"
    objects: {
      platformTenant: Prisma.$PlatformTenantPayload<ExtArgs>
    }
    scalars: $Extensions.GetPayloadResult<{
      id: string
      platformTenantId: string
      provider: string
      app: string
      status: string
      enabled: boolean
      hasToken: boolean
      externalId: string | null
      lastSyncedAt: Date | null
      lastError: string | null
      metadataJson: string | null
      createdAt: Date
      updatedAt: Date
    }, ExtArgs["result"]["platformIntegrationConnection"]>
    composites: {}
  }

  type PlatformIntegrationConnectionGetPayload<S extends boolean | null | undefined | PlatformIntegrationConnectionDefaultArgs> = $Result.GetResult<Prisma.$PlatformIntegrationConnectionPayload, S>

  type PlatformIntegrationConnectionCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<PlatformIntegrationConnectionFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: PlatformIntegrationConnectionCountAggregateInputType | true
    }

  export interface PlatformIntegrationConnectionDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['PlatformIntegrationConnection'], meta: { name: 'PlatformIntegrationConnection' } }
    /**
     * Find zero or one PlatformIntegrationConnection that matches the filter.
     * @param {PlatformIntegrationConnectionFindUniqueArgs} args - Arguments to find a PlatformIntegrationConnection
     * @example
     * // Get one PlatformIntegrationConnection
     * const platformIntegrationConnection = await prisma.platformIntegrationConnection.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends PlatformIntegrationConnectionFindUniqueArgs>(args: SelectSubset<T, PlatformIntegrationConnectionFindUniqueArgs<ExtArgs>>): Prisma__PlatformIntegrationConnectionClient<$Result.GetResult<Prisma.$PlatformIntegrationConnectionPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one PlatformIntegrationConnection that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {PlatformIntegrationConnectionFindUniqueOrThrowArgs} args - Arguments to find a PlatformIntegrationConnection
     * @example
     * // Get one PlatformIntegrationConnection
     * const platformIntegrationConnection = await prisma.platformIntegrationConnection.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends PlatformIntegrationConnectionFindUniqueOrThrowArgs>(args: SelectSubset<T, PlatformIntegrationConnectionFindUniqueOrThrowArgs<ExtArgs>>): Prisma__PlatformIntegrationConnectionClient<$Result.GetResult<Prisma.$PlatformIntegrationConnectionPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first PlatformIntegrationConnection that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformIntegrationConnectionFindFirstArgs} args - Arguments to find a PlatformIntegrationConnection
     * @example
     * // Get one PlatformIntegrationConnection
     * const platformIntegrationConnection = await prisma.platformIntegrationConnection.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends PlatformIntegrationConnectionFindFirstArgs>(args?: SelectSubset<T, PlatformIntegrationConnectionFindFirstArgs<ExtArgs>>): Prisma__PlatformIntegrationConnectionClient<$Result.GetResult<Prisma.$PlatformIntegrationConnectionPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first PlatformIntegrationConnection that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformIntegrationConnectionFindFirstOrThrowArgs} args - Arguments to find a PlatformIntegrationConnection
     * @example
     * // Get one PlatformIntegrationConnection
     * const platformIntegrationConnection = await prisma.platformIntegrationConnection.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends PlatformIntegrationConnectionFindFirstOrThrowArgs>(args?: SelectSubset<T, PlatformIntegrationConnectionFindFirstOrThrowArgs<ExtArgs>>): Prisma__PlatformIntegrationConnectionClient<$Result.GetResult<Prisma.$PlatformIntegrationConnectionPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more PlatformIntegrationConnections that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformIntegrationConnectionFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all PlatformIntegrationConnections
     * const platformIntegrationConnections = await prisma.platformIntegrationConnection.findMany()
     * 
     * // Get first 10 PlatformIntegrationConnections
     * const platformIntegrationConnections = await prisma.platformIntegrationConnection.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const platformIntegrationConnectionWithIdOnly = await prisma.platformIntegrationConnection.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends PlatformIntegrationConnectionFindManyArgs>(args?: SelectSubset<T, PlatformIntegrationConnectionFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PlatformIntegrationConnectionPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a PlatformIntegrationConnection.
     * @param {PlatformIntegrationConnectionCreateArgs} args - Arguments to create a PlatformIntegrationConnection.
     * @example
     * // Create one PlatformIntegrationConnection
     * const PlatformIntegrationConnection = await prisma.platformIntegrationConnection.create({
     *   data: {
     *     // ... data to create a PlatformIntegrationConnection
     *   }
     * })
     * 
     */
    create<T extends PlatformIntegrationConnectionCreateArgs>(args: SelectSubset<T, PlatformIntegrationConnectionCreateArgs<ExtArgs>>): Prisma__PlatformIntegrationConnectionClient<$Result.GetResult<Prisma.$PlatformIntegrationConnectionPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many PlatformIntegrationConnections.
     * @param {PlatformIntegrationConnectionCreateManyArgs} args - Arguments to create many PlatformIntegrationConnections.
     * @example
     * // Create many PlatformIntegrationConnections
     * const platformIntegrationConnection = await prisma.platformIntegrationConnection.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends PlatformIntegrationConnectionCreateManyArgs>(args?: SelectSubset<T, PlatformIntegrationConnectionCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many PlatformIntegrationConnections and returns the data saved in the database.
     * @param {PlatformIntegrationConnectionCreateManyAndReturnArgs} args - Arguments to create many PlatformIntegrationConnections.
     * @example
     * // Create many PlatformIntegrationConnections
     * const platformIntegrationConnection = await prisma.platformIntegrationConnection.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many PlatformIntegrationConnections and only return the `id`
     * const platformIntegrationConnectionWithIdOnly = await prisma.platformIntegrationConnection.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends PlatformIntegrationConnectionCreateManyAndReturnArgs>(args?: SelectSubset<T, PlatformIntegrationConnectionCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PlatformIntegrationConnectionPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a PlatformIntegrationConnection.
     * @param {PlatformIntegrationConnectionDeleteArgs} args - Arguments to delete one PlatformIntegrationConnection.
     * @example
     * // Delete one PlatformIntegrationConnection
     * const PlatformIntegrationConnection = await prisma.platformIntegrationConnection.delete({
     *   where: {
     *     // ... filter to delete one PlatformIntegrationConnection
     *   }
     * })
     * 
     */
    delete<T extends PlatformIntegrationConnectionDeleteArgs>(args: SelectSubset<T, PlatformIntegrationConnectionDeleteArgs<ExtArgs>>): Prisma__PlatformIntegrationConnectionClient<$Result.GetResult<Prisma.$PlatformIntegrationConnectionPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one PlatformIntegrationConnection.
     * @param {PlatformIntegrationConnectionUpdateArgs} args - Arguments to update one PlatformIntegrationConnection.
     * @example
     * // Update one PlatformIntegrationConnection
     * const platformIntegrationConnection = await prisma.platformIntegrationConnection.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends PlatformIntegrationConnectionUpdateArgs>(args: SelectSubset<T, PlatformIntegrationConnectionUpdateArgs<ExtArgs>>): Prisma__PlatformIntegrationConnectionClient<$Result.GetResult<Prisma.$PlatformIntegrationConnectionPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more PlatformIntegrationConnections.
     * @param {PlatformIntegrationConnectionDeleteManyArgs} args - Arguments to filter PlatformIntegrationConnections to delete.
     * @example
     * // Delete a few PlatformIntegrationConnections
     * const { count } = await prisma.platformIntegrationConnection.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends PlatformIntegrationConnectionDeleteManyArgs>(args?: SelectSubset<T, PlatformIntegrationConnectionDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more PlatformIntegrationConnections.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformIntegrationConnectionUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many PlatformIntegrationConnections
     * const platformIntegrationConnection = await prisma.platformIntegrationConnection.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends PlatformIntegrationConnectionUpdateManyArgs>(args: SelectSubset<T, PlatformIntegrationConnectionUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more PlatformIntegrationConnections and returns the data updated in the database.
     * @param {PlatformIntegrationConnectionUpdateManyAndReturnArgs} args - Arguments to update many PlatformIntegrationConnections.
     * @example
     * // Update many PlatformIntegrationConnections
     * const platformIntegrationConnection = await prisma.platformIntegrationConnection.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more PlatformIntegrationConnections and only return the `id`
     * const platformIntegrationConnectionWithIdOnly = await prisma.platformIntegrationConnection.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends PlatformIntegrationConnectionUpdateManyAndReturnArgs>(args: SelectSubset<T, PlatformIntegrationConnectionUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PlatformIntegrationConnectionPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one PlatformIntegrationConnection.
     * @param {PlatformIntegrationConnectionUpsertArgs} args - Arguments to update or create a PlatformIntegrationConnection.
     * @example
     * // Update or create a PlatformIntegrationConnection
     * const platformIntegrationConnection = await prisma.platformIntegrationConnection.upsert({
     *   create: {
     *     // ... data to create a PlatformIntegrationConnection
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the PlatformIntegrationConnection we want to update
     *   }
     * })
     */
    upsert<T extends PlatformIntegrationConnectionUpsertArgs>(args: SelectSubset<T, PlatformIntegrationConnectionUpsertArgs<ExtArgs>>): Prisma__PlatformIntegrationConnectionClient<$Result.GetResult<Prisma.$PlatformIntegrationConnectionPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of PlatformIntegrationConnections.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformIntegrationConnectionCountArgs} args - Arguments to filter PlatformIntegrationConnections to count.
     * @example
     * // Count the number of PlatformIntegrationConnections
     * const count = await prisma.platformIntegrationConnection.count({
     *   where: {
     *     // ... the filter for the PlatformIntegrationConnections we want to count
     *   }
     * })
    **/
    count<T extends PlatformIntegrationConnectionCountArgs>(
      args?: Subset<T, PlatformIntegrationConnectionCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], PlatformIntegrationConnectionCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a PlatformIntegrationConnection.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformIntegrationConnectionAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends PlatformIntegrationConnectionAggregateArgs>(args: Subset<T, PlatformIntegrationConnectionAggregateArgs>): Prisma.PrismaPromise<GetPlatformIntegrationConnectionAggregateType<T>>

    /**
     * Group by PlatformIntegrationConnection.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformIntegrationConnectionGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends PlatformIntegrationConnectionGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: PlatformIntegrationConnectionGroupByArgs['orderBy'] }
        : { orderBy?: PlatformIntegrationConnectionGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, PlatformIntegrationConnectionGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetPlatformIntegrationConnectionGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the PlatformIntegrationConnection model
   */
  readonly fields: PlatformIntegrationConnectionFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for PlatformIntegrationConnection.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__PlatformIntegrationConnectionClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    platformTenant<T extends PlatformTenantDefaultArgs<ExtArgs> = {}>(args?: Subset<T, PlatformTenantDefaultArgs<ExtArgs>>): Prisma__PlatformTenantClient<$Result.GetResult<Prisma.$PlatformTenantPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the PlatformIntegrationConnection model
   */
  interface PlatformIntegrationConnectionFieldRefs {
    readonly id: FieldRef<"PlatformIntegrationConnection", 'String'>
    readonly platformTenantId: FieldRef<"PlatformIntegrationConnection", 'String'>
    readonly provider: FieldRef<"PlatformIntegrationConnection", 'String'>
    readonly app: FieldRef<"PlatformIntegrationConnection", 'String'>
    readonly status: FieldRef<"PlatformIntegrationConnection", 'String'>
    readonly enabled: FieldRef<"PlatformIntegrationConnection", 'Boolean'>
    readonly hasToken: FieldRef<"PlatformIntegrationConnection", 'Boolean'>
    readonly externalId: FieldRef<"PlatformIntegrationConnection", 'String'>
    readonly lastSyncedAt: FieldRef<"PlatformIntegrationConnection", 'DateTime'>
    readonly lastError: FieldRef<"PlatformIntegrationConnection", 'String'>
    readonly metadataJson: FieldRef<"PlatformIntegrationConnection", 'String'>
    readonly createdAt: FieldRef<"PlatformIntegrationConnection", 'DateTime'>
    readonly updatedAt: FieldRef<"PlatformIntegrationConnection", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * PlatformIntegrationConnection findUnique
   */
  export type PlatformIntegrationConnectionFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformIntegrationConnection
     */
    select?: PlatformIntegrationConnectionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformIntegrationConnection
     */
    omit?: PlatformIntegrationConnectionOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformIntegrationConnectionInclude<ExtArgs> | null
    /**
     * Filter, which PlatformIntegrationConnection to fetch.
     */
    where: PlatformIntegrationConnectionWhereUniqueInput
  }

  /**
   * PlatformIntegrationConnection findUniqueOrThrow
   */
  export type PlatformIntegrationConnectionFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformIntegrationConnection
     */
    select?: PlatformIntegrationConnectionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformIntegrationConnection
     */
    omit?: PlatformIntegrationConnectionOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformIntegrationConnectionInclude<ExtArgs> | null
    /**
     * Filter, which PlatformIntegrationConnection to fetch.
     */
    where: PlatformIntegrationConnectionWhereUniqueInput
  }

  /**
   * PlatformIntegrationConnection findFirst
   */
  export type PlatformIntegrationConnectionFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformIntegrationConnection
     */
    select?: PlatformIntegrationConnectionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformIntegrationConnection
     */
    omit?: PlatformIntegrationConnectionOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformIntegrationConnectionInclude<ExtArgs> | null
    /**
     * Filter, which PlatformIntegrationConnection to fetch.
     */
    where?: PlatformIntegrationConnectionWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PlatformIntegrationConnections to fetch.
     */
    orderBy?: PlatformIntegrationConnectionOrderByWithRelationInput | PlatformIntegrationConnectionOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for PlatformIntegrationConnections.
     */
    cursor?: PlatformIntegrationConnectionWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PlatformIntegrationConnections from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PlatformIntegrationConnections.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of PlatformIntegrationConnections.
     */
    distinct?: PlatformIntegrationConnectionScalarFieldEnum | PlatformIntegrationConnectionScalarFieldEnum[]
  }

  /**
   * PlatformIntegrationConnection findFirstOrThrow
   */
  export type PlatformIntegrationConnectionFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformIntegrationConnection
     */
    select?: PlatformIntegrationConnectionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformIntegrationConnection
     */
    omit?: PlatformIntegrationConnectionOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformIntegrationConnectionInclude<ExtArgs> | null
    /**
     * Filter, which PlatformIntegrationConnection to fetch.
     */
    where?: PlatformIntegrationConnectionWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PlatformIntegrationConnections to fetch.
     */
    orderBy?: PlatformIntegrationConnectionOrderByWithRelationInput | PlatformIntegrationConnectionOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for PlatformIntegrationConnections.
     */
    cursor?: PlatformIntegrationConnectionWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PlatformIntegrationConnections from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PlatformIntegrationConnections.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of PlatformIntegrationConnections.
     */
    distinct?: PlatformIntegrationConnectionScalarFieldEnum | PlatformIntegrationConnectionScalarFieldEnum[]
  }

  /**
   * PlatformIntegrationConnection findMany
   */
  export type PlatformIntegrationConnectionFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformIntegrationConnection
     */
    select?: PlatformIntegrationConnectionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformIntegrationConnection
     */
    omit?: PlatformIntegrationConnectionOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformIntegrationConnectionInclude<ExtArgs> | null
    /**
     * Filter, which PlatformIntegrationConnections to fetch.
     */
    where?: PlatformIntegrationConnectionWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PlatformIntegrationConnections to fetch.
     */
    orderBy?: PlatformIntegrationConnectionOrderByWithRelationInput | PlatformIntegrationConnectionOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing PlatformIntegrationConnections.
     */
    cursor?: PlatformIntegrationConnectionWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PlatformIntegrationConnections from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PlatformIntegrationConnections.
     */
    skip?: number
    distinct?: PlatformIntegrationConnectionScalarFieldEnum | PlatformIntegrationConnectionScalarFieldEnum[]
  }

  /**
   * PlatformIntegrationConnection create
   */
  export type PlatformIntegrationConnectionCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformIntegrationConnection
     */
    select?: PlatformIntegrationConnectionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformIntegrationConnection
     */
    omit?: PlatformIntegrationConnectionOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformIntegrationConnectionInclude<ExtArgs> | null
    /**
     * The data needed to create a PlatformIntegrationConnection.
     */
    data: XOR<PlatformIntegrationConnectionCreateInput, PlatformIntegrationConnectionUncheckedCreateInput>
  }

  /**
   * PlatformIntegrationConnection createMany
   */
  export type PlatformIntegrationConnectionCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many PlatformIntegrationConnections.
     */
    data: PlatformIntegrationConnectionCreateManyInput | PlatformIntegrationConnectionCreateManyInput[]
  }

  /**
   * PlatformIntegrationConnection createManyAndReturn
   */
  export type PlatformIntegrationConnectionCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformIntegrationConnection
     */
    select?: PlatformIntegrationConnectionSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformIntegrationConnection
     */
    omit?: PlatformIntegrationConnectionOmit<ExtArgs> | null
    /**
     * The data used to create many PlatformIntegrationConnections.
     */
    data: PlatformIntegrationConnectionCreateManyInput | PlatformIntegrationConnectionCreateManyInput[]
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformIntegrationConnectionIncludeCreateManyAndReturn<ExtArgs> | null
  }

  /**
   * PlatformIntegrationConnection update
   */
  export type PlatformIntegrationConnectionUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformIntegrationConnection
     */
    select?: PlatformIntegrationConnectionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformIntegrationConnection
     */
    omit?: PlatformIntegrationConnectionOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformIntegrationConnectionInclude<ExtArgs> | null
    /**
     * The data needed to update a PlatformIntegrationConnection.
     */
    data: XOR<PlatformIntegrationConnectionUpdateInput, PlatformIntegrationConnectionUncheckedUpdateInput>
    /**
     * Choose, which PlatformIntegrationConnection to update.
     */
    where: PlatformIntegrationConnectionWhereUniqueInput
  }

  /**
   * PlatformIntegrationConnection updateMany
   */
  export type PlatformIntegrationConnectionUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update PlatformIntegrationConnections.
     */
    data: XOR<PlatformIntegrationConnectionUpdateManyMutationInput, PlatformIntegrationConnectionUncheckedUpdateManyInput>
    /**
     * Filter which PlatformIntegrationConnections to update
     */
    where?: PlatformIntegrationConnectionWhereInput
    /**
     * Limit how many PlatformIntegrationConnections to update.
     */
    limit?: number
  }

  /**
   * PlatformIntegrationConnection updateManyAndReturn
   */
  export type PlatformIntegrationConnectionUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformIntegrationConnection
     */
    select?: PlatformIntegrationConnectionSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformIntegrationConnection
     */
    omit?: PlatformIntegrationConnectionOmit<ExtArgs> | null
    /**
     * The data used to update PlatformIntegrationConnections.
     */
    data: XOR<PlatformIntegrationConnectionUpdateManyMutationInput, PlatformIntegrationConnectionUncheckedUpdateManyInput>
    /**
     * Filter which PlatformIntegrationConnections to update
     */
    where?: PlatformIntegrationConnectionWhereInput
    /**
     * Limit how many PlatformIntegrationConnections to update.
     */
    limit?: number
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformIntegrationConnectionIncludeUpdateManyAndReturn<ExtArgs> | null
  }

  /**
   * PlatformIntegrationConnection upsert
   */
  export type PlatformIntegrationConnectionUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformIntegrationConnection
     */
    select?: PlatformIntegrationConnectionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformIntegrationConnection
     */
    omit?: PlatformIntegrationConnectionOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformIntegrationConnectionInclude<ExtArgs> | null
    /**
     * The filter to search for the PlatformIntegrationConnection to update in case it exists.
     */
    where: PlatformIntegrationConnectionWhereUniqueInput
    /**
     * In case the PlatformIntegrationConnection found by the `where` argument doesn't exist, create a new PlatformIntegrationConnection with this data.
     */
    create: XOR<PlatformIntegrationConnectionCreateInput, PlatformIntegrationConnectionUncheckedCreateInput>
    /**
     * In case the PlatformIntegrationConnection was found with the provided `where` argument, update it with this data.
     */
    update: XOR<PlatformIntegrationConnectionUpdateInput, PlatformIntegrationConnectionUncheckedUpdateInput>
  }

  /**
   * PlatformIntegrationConnection delete
   */
  export type PlatformIntegrationConnectionDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformIntegrationConnection
     */
    select?: PlatformIntegrationConnectionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformIntegrationConnection
     */
    omit?: PlatformIntegrationConnectionOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformIntegrationConnectionInclude<ExtArgs> | null
    /**
     * Filter which PlatformIntegrationConnection to delete.
     */
    where: PlatformIntegrationConnectionWhereUniqueInput
  }

  /**
   * PlatformIntegrationConnection deleteMany
   */
  export type PlatformIntegrationConnectionDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which PlatformIntegrationConnections to delete
     */
    where?: PlatformIntegrationConnectionWhereInput
    /**
     * Limit how many PlatformIntegrationConnections to delete.
     */
    limit?: number
  }

  /**
   * PlatformIntegrationConnection without action
   */
  export type PlatformIntegrationConnectionDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformIntegrationConnection
     */
    select?: PlatformIntegrationConnectionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformIntegrationConnection
     */
    omit?: PlatformIntegrationConnectionOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformIntegrationConnectionInclude<ExtArgs> | null
  }


  /**
   * Model PlatformSsoConfig
   */

  export type AggregatePlatformSsoConfig = {
    _count: PlatformSsoConfigCountAggregateOutputType | null
    _min: PlatformSsoConfigMinAggregateOutputType | null
    _max: PlatformSsoConfigMaxAggregateOutputType | null
  }

  export type PlatformSsoConfigMinAggregateOutputType = {
    id: string | null
    platformTenantId: string | null
    provider: string | null
    enabled: boolean | null
    autoProvision: boolean | null
    domain: string | null
    enforceSso: boolean | null
    metadataJson: string | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type PlatformSsoConfigMaxAggregateOutputType = {
    id: string | null
    platformTenantId: string | null
    provider: string | null
    enabled: boolean | null
    autoProvision: boolean | null
    domain: string | null
    enforceSso: boolean | null
    metadataJson: string | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type PlatformSsoConfigCountAggregateOutputType = {
    id: number
    platformTenantId: number
    provider: number
    enabled: number
    autoProvision: number
    domain: number
    enforceSso: number
    metadataJson: number
    createdAt: number
    updatedAt: number
    _all: number
  }


  export type PlatformSsoConfigMinAggregateInputType = {
    id?: true
    platformTenantId?: true
    provider?: true
    enabled?: true
    autoProvision?: true
    domain?: true
    enforceSso?: true
    metadataJson?: true
    createdAt?: true
    updatedAt?: true
  }

  export type PlatformSsoConfigMaxAggregateInputType = {
    id?: true
    platformTenantId?: true
    provider?: true
    enabled?: true
    autoProvision?: true
    domain?: true
    enforceSso?: true
    metadataJson?: true
    createdAt?: true
    updatedAt?: true
  }

  export type PlatformSsoConfigCountAggregateInputType = {
    id?: true
    platformTenantId?: true
    provider?: true
    enabled?: true
    autoProvision?: true
    domain?: true
    enforceSso?: true
    metadataJson?: true
    createdAt?: true
    updatedAt?: true
    _all?: true
  }

  export type PlatformSsoConfigAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which PlatformSsoConfig to aggregate.
     */
    where?: PlatformSsoConfigWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PlatformSsoConfigs to fetch.
     */
    orderBy?: PlatformSsoConfigOrderByWithRelationInput | PlatformSsoConfigOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: PlatformSsoConfigWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PlatformSsoConfigs from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PlatformSsoConfigs.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned PlatformSsoConfigs
    **/
    _count?: true | PlatformSsoConfigCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: PlatformSsoConfigMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: PlatformSsoConfigMaxAggregateInputType
  }

  export type GetPlatformSsoConfigAggregateType<T extends PlatformSsoConfigAggregateArgs> = {
        [P in keyof T & keyof AggregatePlatformSsoConfig]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregatePlatformSsoConfig[P]>
      : GetScalarType<T[P], AggregatePlatformSsoConfig[P]>
  }




  export type PlatformSsoConfigGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: PlatformSsoConfigWhereInput
    orderBy?: PlatformSsoConfigOrderByWithAggregationInput | PlatformSsoConfigOrderByWithAggregationInput[]
    by: PlatformSsoConfigScalarFieldEnum[] | PlatformSsoConfigScalarFieldEnum
    having?: PlatformSsoConfigScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: PlatformSsoConfigCountAggregateInputType | true
    _min?: PlatformSsoConfigMinAggregateInputType
    _max?: PlatformSsoConfigMaxAggregateInputType
  }

  export type PlatformSsoConfigGroupByOutputType = {
    id: string
    platformTenantId: string
    provider: string
    enabled: boolean
    autoProvision: boolean
    domain: string | null
    enforceSso: boolean
    metadataJson: string | null
    createdAt: Date
    updatedAt: Date
    _count: PlatformSsoConfigCountAggregateOutputType | null
    _min: PlatformSsoConfigMinAggregateOutputType | null
    _max: PlatformSsoConfigMaxAggregateOutputType | null
  }

  type GetPlatformSsoConfigGroupByPayload<T extends PlatformSsoConfigGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<PlatformSsoConfigGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof PlatformSsoConfigGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], PlatformSsoConfigGroupByOutputType[P]>
            : GetScalarType<T[P], PlatformSsoConfigGroupByOutputType[P]>
        }
      >
    >


  export type PlatformSsoConfigSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    platformTenantId?: boolean
    provider?: boolean
    enabled?: boolean
    autoProvision?: boolean
    domain?: boolean
    enforceSso?: boolean
    metadataJson?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    platformTenant?: boolean | PlatformTenantDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["platformSsoConfig"]>

  export type PlatformSsoConfigSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    platformTenantId?: boolean
    provider?: boolean
    enabled?: boolean
    autoProvision?: boolean
    domain?: boolean
    enforceSso?: boolean
    metadataJson?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    platformTenant?: boolean | PlatformTenantDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["platformSsoConfig"]>

  export type PlatformSsoConfigSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    platformTenantId?: boolean
    provider?: boolean
    enabled?: boolean
    autoProvision?: boolean
    domain?: boolean
    enforceSso?: boolean
    metadataJson?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    platformTenant?: boolean | PlatformTenantDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["platformSsoConfig"]>

  export type PlatformSsoConfigSelectScalar = {
    id?: boolean
    platformTenantId?: boolean
    provider?: boolean
    enabled?: boolean
    autoProvision?: boolean
    domain?: boolean
    enforceSso?: boolean
    metadataJson?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }

  export type PlatformSsoConfigOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "platformTenantId" | "provider" | "enabled" | "autoProvision" | "domain" | "enforceSso" | "metadataJson" | "createdAt" | "updatedAt", ExtArgs["result"]["platformSsoConfig"]>
  export type PlatformSsoConfigInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    platformTenant?: boolean | PlatformTenantDefaultArgs<ExtArgs>
  }
  export type PlatformSsoConfigIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    platformTenant?: boolean | PlatformTenantDefaultArgs<ExtArgs>
  }
  export type PlatformSsoConfigIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    platformTenant?: boolean | PlatformTenantDefaultArgs<ExtArgs>
  }

  export type $PlatformSsoConfigPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "PlatformSsoConfig"
    objects: {
      platformTenant: Prisma.$PlatformTenantPayload<ExtArgs>
    }
    scalars: $Extensions.GetPayloadResult<{
      id: string
      platformTenantId: string
      provider: string
      enabled: boolean
      autoProvision: boolean
      domain: string | null
      enforceSso: boolean
      metadataJson: string | null
      createdAt: Date
      updatedAt: Date
    }, ExtArgs["result"]["platformSsoConfig"]>
    composites: {}
  }

  type PlatformSsoConfigGetPayload<S extends boolean | null | undefined | PlatformSsoConfigDefaultArgs> = $Result.GetResult<Prisma.$PlatformSsoConfigPayload, S>

  type PlatformSsoConfigCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<PlatformSsoConfigFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: PlatformSsoConfigCountAggregateInputType | true
    }

  export interface PlatformSsoConfigDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['PlatformSsoConfig'], meta: { name: 'PlatformSsoConfig' } }
    /**
     * Find zero or one PlatformSsoConfig that matches the filter.
     * @param {PlatformSsoConfigFindUniqueArgs} args - Arguments to find a PlatformSsoConfig
     * @example
     * // Get one PlatformSsoConfig
     * const platformSsoConfig = await prisma.platformSsoConfig.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends PlatformSsoConfigFindUniqueArgs>(args: SelectSubset<T, PlatformSsoConfigFindUniqueArgs<ExtArgs>>): Prisma__PlatformSsoConfigClient<$Result.GetResult<Prisma.$PlatformSsoConfigPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one PlatformSsoConfig that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {PlatformSsoConfigFindUniqueOrThrowArgs} args - Arguments to find a PlatformSsoConfig
     * @example
     * // Get one PlatformSsoConfig
     * const platformSsoConfig = await prisma.platformSsoConfig.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends PlatformSsoConfigFindUniqueOrThrowArgs>(args: SelectSubset<T, PlatformSsoConfigFindUniqueOrThrowArgs<ExtArgs>>): Prisma__PlatformSsoConfigClient<$Result.GetResult<Prisma.$PlatformSsoConfigPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first PlatformSsoConfig that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformSsoConfigFindFirstArgs} args - Arguments to find a PlatformSsoConfig
     * @example
     * // Get one PlatformSsoConfig
     * const platformSsoConfig = await prisma.platformSsoConfig.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends PlatformSsoConfigFindFirstArgs>(args?: SelectSubset<T, PlatformSsoConfigFindFirstArgs<ExtArgs>>): Prisma__PlatformSsoConfigClient<$Result.GetResult<Prisma.$PlatformSsoConfigPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first PlatformSsoConfig that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformSsoConfigFindFirstOrThrowArgs} args - Arguments to find a PlatformSsoConfig
     * @example
     * // Get one PlatformSsoConfig
     * const platformSsoConfig = await prisma.platformSsoConfig.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends PlatformSsoConfigFindFirstOrThrowArgs>(args?: SelectSubset<T, PlatformSsoConfigFindFirstOrThrowArgs<ExtArgs>>): Prisma__PlatformSsoConfigClient<$Result.GetResult<Prisma.$PlatformSsoConfigPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more PlatformSsoConfigs that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformSsoConfigFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all PlatformSsoConfigs
     * const platformSsoConfigs = await prisma.platformSsoConfig.findMany()
     * 
     * // Get first 10 PlatformSsoConfigs
     * const platformSsoConfigs = await prisma.platformSsoConfig.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const platformSsoConfigWithIdOnly = await prisma.platformSsoConfig.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends PlatformSsoConfigFindManyArgs>(args?: SelectSubset<T, PlatformSsoConfigFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PlatformSsoConfigPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a PlatformSsoConfig.
     * @param {PlatformSsoConfigCreateArgs} args - Arguments to create a PlatformSsoConfig.
     * @example
     * // Create one PlatformSsoConfig
     * const PlatformSsoConfig = await prisma.platformSsoConfig.create({
     *   data: {
     *     // ... data to create a PlatformSsoConfig
     *   }
     * })
     * 
     */
    create<T extends PlatformSsoConfigCreateArgs>(args: SelectSubset<T, PlatformSsoConfigCreateArgs<ExtArgs>>): Prisma__PlatformSsoConfigClient<$Result.GetResult<Prisma.$PlatformSsoConfigPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many PlatformSsoConfigs.
     * @param {PlatformSsoConfigCreateManyArgs} args - Arguments to create many PlatformSsoConfigs.
     * @example
     * // Create many PlatformSsoConfigs
     * const platformSsoConfig = await prisma.platformSsoConfig.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends PlatformSsoConfigCreateManyArgs>(args?: SelectSubset<T, PlatformSsoConfigCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many PlatformSsoConfigs and returns the data saved in the database.
     * @param {PlatformSsoConfigCreateManyAndReturnArgs} args - Arguments to create many PlatformSsoConfigs.
     * @example
     * // Create many PlatformSsoConfigs
     * const platformSsoConfig = await prisma.platformSsoConfig.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many PlatformSsoConfigs and only return the `id`
     * const platformSsoConfigWithIdOnly = await prisma.platformSsoConfig.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends PlatformSsoConfigCreateManyAndReturnArgs>(args?: SelectSubset<T, PlatformSsoConfigCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PlatformSsoConfigPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a PlatformSsoConfig.
     * @param {PlatformSsoConfigDeleteArgs} args - Arguments to delete one PlatformSsoConfig.
     * @example
     * // Delete one PlatformSsoConfig
     * const PlatformSsoConfig = await prisma.platformSsoConfig.delete({
     *   where: {
     *     // ... filter to delete one PlatformSsoConfig
     *   }
     * })
     * 
     */
    delete<T extends PlatformSsoConfigDeleteArgs>(args: SelectSubset<T, PlatformSsoConfigDeleteArgs<ExtArgs>>): Prisma__PlatformSsoConfigClient<$Result.GetResult<Prisma.$PlatformSsoConfigPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one PlatformSsoConfig.
     * @param {PlatformSsoConfigUpdateArgs} args - Arguments to update one PlatformSsoConfig.
     * @example
     * // Update one PlatformSsoConfig
     * const platformSsoConfig = await prisma.platformSsoConfig.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends PlatformSsoConfigUpdateArgs>(args: SelectSubset<T, PlatformSsoConfigUpdateArgs<ExtArgs>>): Prisma__PlatformSsoConfigClient<$Result.GetResult<Prisma.$PlatformSsoConfigPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more PlatformSsoConfigs.
     * @param {PlatformSsoConfigDeleteManyArgs} args - Arguments to filter PlatformSsoConfigs to delete.
     * @example
     * // Delete a few PlatformSsoConfigs
     * const { count } = await prisma.platformSsoConfig.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends PlatformSsoConfigDeleteManyArgs>(args?: SelectSubset<T, PlatformSsoConfigDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more PlatformSsoConfigs.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformSsoConfigUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many PlatformSsoConfigs
     * const platformSsoConfig = await prisma.platformSsoConfig.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends PlatformSsoConfigUpdateManyArgs>(args: SelectSubset<T, PlatformSsoConfigUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more PlatformSsoConfigs and returns the data updated in the database.
     * @param {PlatformSsoConfigUpdateManyAndReturnArgs} args - Arguments to update many PlatformSsoConfigs.
     * @example
     * // Update many PlatformSsoConfigs
     * const platformSsoConfig = await prisma.platformSsoConfig.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more PlatformSsoConfigs and only return the `id`
     * const platformSsoConfigWithIdOnly = await prisma.platformSsoConfig.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends PlatformSsoConfigUpdateManyAndReturnArgs>(args: SelectSubset<T, PlatformSsoConfigUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PlatformSsoConfigPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one PlatformSsoConfig.
     * @param {PlatformSsoConfigUpsertArgs} args - Arguments to update or create a PlatformSsoConfig.
     * @example
     * // Update or create a PlatformSsoConfig
     * const platformSsoConfig = await prisma.platformSsoConfig.upsert({
     *   create: {
     *     // ... data to create a PlatformSsoConfig
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the PlatformSsoConfig we want to update
     *   }
     * })
     */
    upsert<T extends PlatformSsoConfigUpsertArgs>(args: SelectSubset<T, PlatformSsoConfigUpsertArgs<ExtArgs>>): Prisma__PlatformSsoConfigClient<$Result.GetResult<Prisma.$PlatformSsoConfigPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of PlatformSsoConfigs.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformSsoConfigCountArgs} args - Arguments to filter PlatformSsoConfigs to count.
     * @example
     * // Count the number of PlatformSsoConfigs
     * const count = await prisma.platformSsoConfig.count({
     *   where: {
     *     // ... the filter for the PlatformSsoConfigs we want to count
     *   }
     * })
    **/
    count<T extends PlatformSsoConfigCountArgs>(
      args?: Subset<T, PlatformSsoConfigCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], PlatformSsoConfigCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a PlatformSsoConfig.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformSsoConfigAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends PlatformSsoConfigAggregateArgs>(args: Subset<T, PlatformSsoConfigAggregateArgs>): Prisma.PrismaPromise<GetPlatformSsoConfigAggregateType<T>>

    /**
     * Group by PlatformSsoConfig.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformSsoConfigGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends PlatformSsoConfigGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: PlatformSsoConfigGroupByArgs['orderBy'] }
        : { orderBy?: PlatformSsoConfigGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, PlatformSsoConfigGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetPlatformSsoConfigGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the PlatformSsoConfig model
   */
  readonly fields: PlatformSsoConfigFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for PlatformSsoConfig.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__PlatformSsoConfigClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    platformTenant<T extends PlatformTenantDefaultArgs<ExtArgs> = {}>(args?: Subset<T, PlatformTenantDefaultArgs<ExtArgs>>): Prisma__PlatformTenantClient<$Result.GetResult<Prisma.$PlatformTenantPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the PlatformSsoConfig model
   */
  interface PlatformSsoConfigFieldRefs {
    readonly id: FieldRef<"PlatformSsoConfig", 'String'>
    readonly platformTenantId: FieldRef<"PlatformSsoConfig", 'String'>
    readonly provider: FieldRef<"PlatformSsoConfig", 'String'>
    readonly enabled: FieldRef<"PlatformSsoConfig", 'Boolean'>
    readonly autoProvision: FieldRef<"PlatformSsoConfig", 'Boolean'>
    readonly domain: FieldRef<"PlatformSsoConfig", 'String'>
    readonly enforceSso: FieldRef<"PlatformSsoConfig", 'Boolean'>
    readonly metadataJson: FieldRef<"PlatformSsoConfig", 'String'>
    readonly createdAt: FieldRef<"PlatformSsoConfig", 'DateTime'>
    readonly updatedAt: FieldRef<"PlatformSsoConfig", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * PlatformSsoConfig findUnique
   */
  export type PlatformSsoConfigFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformSsoConfig
     */
    select?: PlatformSsoConfigSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformSsoConfig
     */
    omit?: PlatformSsoConfigOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformSsoConfigInclude<ExtArgs> | null
    /**
     * Filter, which PlatformSsoConfig to fetch.
     */
    where: PlatformSsoConfigWhereUniqueInput
  }

  /**
   * PlatformSsoConfig findUniqueOrThrow
   */
  export type PlatformSsoConfigFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformSsoConfig
     */
    select?: PlatformSsoConfigSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformSsoConfig
     */
    omit?: PlatformSsoConfigOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformSsoConfigInclude<ExtArgs> | null
    /**
     * Filter, which PlatformSsoConfig to fetch.
     */
    where: PlatformSsoConfigWhereUniqueInput
  }

  /**
   * PlatformSsoConfig findFirst
   */
  export type PlatformSsoConfigFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformSsoConfig
     */
    select?: PlatformSsoConfigSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformSsoConfig
     */
    omit?: PlatformSsoConfigOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformSsoConfigInclude<ExtArgs> | null
    /**
     * Filter, which PlatformSsoConfig to fetch.
     */
    where?: PlatformSsoConfigWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PlatformSsoConfigs to fetch.
     */
    orderBy?: PlatformSsoConfigOrderByWithRelationInput | PlatformSsoConfigOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for PlatformSsoConfigs.
     */
    cursor?: PlatformSsoConfigWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PlatformSsoConfigs from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PlatformSsoConfigs.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of PlatformSsoConfigs.
     */
    distinct?: PlatformSsoConfigScalarFieldEnum | PlatformSsoConfigScalarFieldEnum[]
  }

  /**
   * PlatformSsoConfig findFirstOrThrow
   */
  export type PlatformSsoConfigFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformSsoConfig
     */
    select?: PlatformSsoConfigSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformSsoConfig
     */
    omit?: PlatformSsoConfigOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformSsoConfigInclude<ExtArgs> | null
    /**
     * Filter, which PlatformSsoConfig to fetch.
     */
    where?: PlatformSsoConfigWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PlatformSsoConfigs to fetch.
     */
    orderBy?: PlatformSsoConfigOrderByWithRelationInput | PlatformSsoConfigOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for PlatformSsoConfigs.
     */
    cursor?: PlatformSsoConfigWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PlatformSsoConfigs from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PlatformSsoConfigs.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of PlatformSsoConfigs.
     */
    distinct?: PlatformSsoConfigScalarFieldEnum | PlatformSsoConfigScalarFieldEnum[]
  }

  /**
   * PlatformSsoConfig findMany
   */
  export type PlatformSsoConfigFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformSsoConfig
     */
    select?: PlatformSsoConfigSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformSsoConfig
     */
    omit?: PlatformSsoConfigOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformSsoConfigInclude<ExtArgs> | null
    /**
     * Filter, which PlatformSsoConfigs to fetch.
     */
    where?: PlatformSsoConfigWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PlatformSsoConfigs to fetch.
     */
    orderBy?: PlatformSsoConfigOrderByWithRelationInput | PlatformSsoConfigOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing PlatformSsoConfigs.
     */
    cursor?: PlatformSsoConfigWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PlatformSsoConfigs from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PlatformSsoConfigs.
     */
    skip?: number
    distinct?: PlatformSsoConfigScalarFieldEnum | PlatformSsoConfigScalarFieldEnum[]
  }

  /**
   * PlatformSsoConfig create
   */
  export type PlatformSsoConfigCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformSsoConfig
     */
    select?: PlatformSsoConfigSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformSsoConfig
     */
    omit?: PlatformSsoConfigOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformSsoConfigInclude<ExtArgs> | null
    /**
     * The data needed to create a PlatformSsoConfig.
     */
    data: XOR<PlatformSsoConfigCreateInput, PlatformSsoConfigUncheckedCreateInput>
  }

  /**
   * PlatformSsoConfig createMany
   */
  export type PlatformSsoConfigCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many PlatformSsoConfigs.
     */
    data: PlatformSsoConfigCreateManyInput | PlatformSsoConfigCreateManyInput[]
  }

  /**
   * PlatformSsoConfig createManyAndReturn
   */
  export type PlatformSsoConfigCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformSsoConfig
     */
    select?: PlatformSsoConfigSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformSsoConfig
     */
    omit?: PlatformSsoConfigOmit<ExtArgs> | null
    /**
     * The data used to create many PlatformSsoConfigs.
     */
    data: PlatformSsoConfigCreateManyInput | PlatformSsoConfigCreateManyInput[]
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformSsoConfigIncludeCreateManyAndReturn<ExtArgs> | null
  }

  /**
   * PlatformSsoConfig update
   */
  export type PlatformSsoConfigUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformSsoConfig
     */
    select?: PlatformSsoConfigSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformSsoConfig
     */
    omit?: PlatformSsoConfigOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformSsoConfigInclude<ExtArgs> | null
    /**
     * The data needed to update a PlatformSsoConfig.
     */
    data: XOR<PlatformSsoConfigUpdateInput, PlatformSsoConfigUncheckedUpdateInput>
    /**
     * Choose, which PlatformSsoConfig to update.
     */
    where: PlatformSsoConfigWhereUniqueInput
  }

  /**
   * PlatformSsoConfig updateMany
   */
  export type PlatformSsoConfigUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update PlatformSsoConfigs.
     */
    data: XOR<PlatformSsoConfigUpdateManyMutationInput, PlatformSsoConfigUncheckedUpdateManyInput>
    /**
     * Filter which PlatformSsoConfigs to update
     */
    where?: PlatformSsoConfigWhereInput
    /**
     * Limit how many PlatformSsoConfigs to update.
     */
    limit?: number
  }

  /**
   * PlatformSsoConfig updateManyAndReturn
   */
  export type PlatformSsoConfigUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformSsoConfig
     */
    select?: PlatformSsoConfigSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformSsoConfig
     */
    omit?: PlatformSsoConfigOmit<ExtArgs> | null
    /**
     * The data used to update PlatformSsoConfigs.
     */
    data: XOR<PlatformSsoConfigUpdateManyMutationInput, PlatformSsoConfigUncheckedUpdateManyInput>
    /**
     * Filter which PlatformSsoConfigs to update
     */
    where?: PlatformSsoConfigWhereInput
    /**
     * Limit how many PlatformSsoConfigs to update.
     */
    limit?: number
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformSsoConfigIncludeUpdateManyAndReturn<ExtArgs> | null
  }

  /**
   * PlatformSsoConfig upsert
   */
  export type PlatformSsoConfigUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformSsoConfig
     */
    select?: PlatformSsoConfigSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformSsoConfig
     */
    omit?: PlatformSsoConfigOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformSsoConfigInclude<ExtArgs> | null
    /**
     * The filter to search for the PlatformSsoConfig to update in case it exists.
     */
    where: PlatformSsoConfigWhereUniqueInput
    /**
     * In case the PlatformSsoConfig found by the `where` argument doesn't exist, create a new PlatformSsoConfig with this data.
     */
    create: XOR<PlatformSsoConfigCreateInput, PlatformSsoConfigUncheckedCreateInput>
    /**
     * In case the PlatformSsoConfig was found with the provided `where` argument, update it with this data.
     */
    update: XOR<PlatformSsoConfigUpdateInput, PlatformSsoConfigUncheckedUpdateInput>
  }

  /**
   * PlatformSsoConfig delete
   */
  export type PlatformSsoConfigDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformSsoConfig
     */
    select?: PlatformSsoConfigSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformSsoConfig
     */
    omit?: PlatformSsoConfigOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformSsoConfigInclude<ExtArgs> | null
    /**
     * Filter which PlatformSsoConfig to delete.
     */
    where: PlatformSsoConfigWhereUniqueInput
  }

  /**
   * PlatformSsoConfig deleteMany
   */
  export type PlatformSsoConfigDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which PlatformSsoConfigs to delete
     */
    where?: PlatformSsoConfigWhereInput
    /**
     * Limit how many PlatformSsoConfigs to delete.
     */
    limit?: number
  }

  /**
   * PlatformSsoConfig without action
   */
  export type PlatformSsoConfigDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformSsoConfig
     */
    select?: PlatformSsoConfigSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformSsoConfig
     */
    omit?: PlatformSsoConfigOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformSsoConfigInclude<ExtArgs> | null
  }


  /**
   * Model PlatformDataResidency
   */

  export type AggregatePlatformDataResidency = {
    _count: PlatformDataResidencyCountAggregateOutputType | null
    _min: PlatformDataResidencyMinAggregateOutputType | null
    _max: PlatformDataResidencyMaxAggregateOutputType | null
  }

  export type PlatformDataResidencyMinAggregateOutputType = {
    id: string | null
    platformTenantId: string | null
    primaryRegion: string | null
    backupRegion: string | null
    complianceJson: string | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type PlatformDataResidencyMaxAggregateOutputType = {
    id: string | null
    platformTenantId: string | null
    primaryRegion: string | null
    backupRegion: string | null
    complianceJson: string | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type PlatformDataResidencyCountAggregateOutputType = {
    id: number
    platformTenantId: number
    primaryRegion: number
    backupRegion: number
    complianceJson: number
    createdAt: number
    updatedAt: number
    _all: number
  }


  export type PlatformDataResidencyMinAggregateInputType = {
    id?: true
    platformTenantId?: true
    primaryRegion?: true
    backupRegion?: true
    complianceJson?: true
    createdAt?: true
    updatedAt?: true
  }

  export type PlatformDataResidencyMaxAggregateInputType = {
    id?: true
    platformTenantId?: true
    primaryRegion?: true
    backupRegion?: true
    complianceJson?: true
    createdAt?: true
    updatedAt?: true
  }

  export type PlatformDataResidencyCountAggregateInputType = {
    id?: true
    platformTenantId?: true
    primaryRegion?: true
    backupRegion?: true
    complianceJson?: true
    createdAt?: true
    updatedAt?: true
    _all?: true
  }

  export type PlatformDataResidencyAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which PlatformDataResidency to aggregate.
     */
    where?: PlatformDataResidencyWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PlatformDataResidencies to fetch.
     */
    orderBy?: PlatformDataResidencyOrderByWithRelationInput | PlatformDataResidencyOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: PlatformDataResidencyWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PlatformDataResidencies from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PlatformDataResidencies.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned PlatformDataResidencies
    **/
    _count?: true | PlatformDataResidencyCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: PlatformDataResidencyMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: PlatformDataResidencyMaxAggregateInputType
  }

  export type GetPlatformDataResidencyAggregateType<T extends PlatformDataResidencyAggregateArgs> = {
        [P in keyof T & keyof AggregatePlatformDataResidency]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregatePlatformDataResidency[P]>
      : GetScalarType<T[P], AggregatePlatformDataResidency[P]>
  }




  export type PlatformDataResidencyGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: PlatformDataResidencyWhereInput
    orderBy?: PlatformDataResidencyOrderByWithAggregationInput | PlatformDataResidencyOrderByWithAggregationInput[]
    by: PlatformDataResidencyScalarFieldEnum[] | PlatformDataResidencyScalarFieldEnum
    having?: PlatformDataResidencyScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: PlatformDataResidencyCountAggregateInputType | true
    _min?: PlatformDataResidencyMinAggregateInputType
    _max?: PlatformDataResidencyMaxAggregateInputType
  }

  export type PlatformDataResidencyGroupByOutputType = {
    id: string
    platformTenantId: string
    primaryRegion: string
    backupRegion: string | null
    complianceJson: string | null
    createdAt: Date
    updatedAt: Date
    _count: PlatformDataResidencyCountAggregateOutputType | null
    _min: PlatformDataResidencyMinAggregateOutputType | null
    _max: PlatformDataResidencyMaxAggregateOutputType | null
  }

  type GetPlatformDataResidencyGroupByPayload<T extends PlatformDataResidencyGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<PlatformDataResidencyGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof PlatformDataResidencyGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], PlatformDataResidencyGroupByOutputType[P]>
            : GetScalarType<T[P], PlatformDataResidencyGroupByOutputType[P]>
        }
      >
    >


  export type PlatformDataResidencySelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    platformTenantId?: boolean
    primaryRegion?: boolean
    backupRegion?: boolean
    complianceJson?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    platformTenant?: boolean | PlatformTenantDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["platformDataResidency"]>

  export type PlatformDataResidencySelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    platformTenantId?: boolean
    primaryRegion?: boolean
    backupRegion?: boolean
    complianceJson?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    platformTenant?: boolean | PlatformTenantDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["platformDataResidency"]>

  export type PlatformDataResidencySelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    platformTenantId?: boolean
    primaryRegion?: boolean
    backupRegion?: boolean
    complianceJson?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    platformTenant?: boolean | PlatformTenantDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["platformDataResidency"]>

  export type PlatformDataResidencySelectScalar = {
    id?: boolean
    platformTenantId?: boolean
    primaryRegion?: boolean
    backupRegion?: boolean
    complianceJson?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }

  export type PlatformDataResidencyOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "platformTenantId" | "primaryRegion" | "backupRegion" | "complianceJson" | "createdAt" | "updatedAt", ExtArgs["result"]["platformDataResidency"]>
  export type PlatformDataResidencyInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    platformTenant?: boolean | PlatformTenantDefaultArgs<ExtArgs>
  }
  export type PlatformDataResidencyIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    platformTenant?: boolean | PlatformTenantDefaultArgs<ExtArgs>
  }
  export type PlatformDataResidencyIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    platformTenant?: boolean | PlatformTenantDefaultArgs<ExtArgs>
  }

  export type $PlatformDataResidencyPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "PlatformDataResidency"
    objects: {
      platformTenant: Prisma.$PlatformTenantPayload<ExtArgs>
    }
    scalars: $Extensions.GetPayloadResult<{
      id: string
      platformTenantId: string
      primaryRegion: string
      backupRegion: string | null
      complianceJson: string | null
      createdAt: Date
      updatedAt: Date
    }, ExtArgs["result"]["platformDataResidency"]>
    composites: {}
  }

  type PlatformDataResidencyGetPayload<S extends boolean | null | undefined | PlatformDataResidencyDefaultArgs> = $Result.GetResult<Prisma.$PlatformDataResidencyPayload, S>

  type PlatformDataResidencyCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<PlatformDataResidencyFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: PlatformDataResidencyCountAggregateInputType | true
    }

  export interface PlatformDataResidencyDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['PlatformDataResidency'], meta: { name: 'PlatformDataResidency' } }
    /**
     * Find zero or one PlatformDataResidency that matches the filter.
     * @param {PlatformDataResidencyFindUniqueArgs} args - Arguments to find a PlatformDataResidency
     * @example
     * // Get one PlatformDataResidency
     * const platformDataResidency = await prisma.platformDataResidency.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends PlatformDataResidencyFindUniqueArgs>(args: SelectSubset<T, PlatformDataResidencyFindUniqueArgs<ExtArgs>>): Prisma__PlatformDataResidencyClient<$Result.GetResult<Prisma.$PlatformDataResidencyPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one PlatformDataResidency that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {PlatformDataResidencyFindUniqueOrThrowArgs} args - Arguments to find a PlatformDataResidency
     * @example
     * // Get one PlatformDataResidency
     * const platformDataResidency = await prisma.platformDataResidency.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends PlatformDataResidencyFindUniqueOrThrowArgs>(args: SelectSubset<T, PlatformDataResidencyFindUniqueOrThrowArgs<ExtArgs>>): Prisma__PlatformDataResidencyClient<$Result.GetResult<Prisma.$PlatformDataResidencyPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first PlatformDataResidency that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformDataResidencyFindFirstArgs} args - Arguments to find a PlatformDataResidency
     * @example
     * // Get one PlatformDataResidency
     * const platformDataResidency = await prisma.platformDataResidency.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends PlatformDataResidencyFindFirstArgs>(args?: SelectSubset<T, PlatformDataResidencyFindFirstArgs<ExtArgs>>): Prisma__PlatformDataResidencyClient<$Result.GetResult<Prisma.$PlatformDataResidencyPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first PlatformDataResidency that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformDataResidencyFindFirstOrThrowArgs} args - Arguments to find a PlatformDataResidency
     * @example
     * // Get one PlatformDataResidency
     * const platformDataResidency = await prisma.platformDataResidency.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends PlatformDataResidencyFindFirstOrThrowArgs>(args?: SelectSubset<T, PlatformDataResidencyFindFirstOrThrowArgs<ExtArgs>>): Prisma__PlatformDataResidencyClient<$Result.GetResult<Prisma.$PlatformDataResidencyPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more PlatformDataResidencies that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformDataResidencyFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all PlatformDataResidencies
     * const platformDataResidencies = await prisma.platformDataResidency.findMany()
     * 
     * // Get first 10 PlatformDataResidencies
     * const platformDataResidencies = await prisma.platformDataResidency.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const platformDataResidencyWithIdOnly = await prisma.platformDataResidency.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends PlatformDataResidencyFindManyArgs>(args?: SelectSubset<T, PlatformDataResidencyFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PlatformDataResidencyPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a PlatformDataResidency.
     * @param {PlatformDataResidencyCreateArgs} args - Arguments to create a PlatformDataResidency.
     * @example
     * // Create one PlatformDataResidency
     * const PlatformDataResidency = await prisma.platformDataResidency.create({
     *   data: {
     *     // ... data to create a PlatformDataResidency
     *   }
     * })
     * 
     */
    create<T extends PlatformDataResidencyCreateArgs>(args: SelectSubset<T, PlatformDataResidencyCreateArgs<ExtArgs>>): Prisma__PlatformDataResidencyClient<$Result.GetResult<Prisma.$PlatformDataResidencyPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many PlatformDataResidencies.
     * @param {PlatformDataResidencyCreateManyArgs} args - Arguments to create many PlatformDataResidencies.
     * @example
     * // Create many PlatformDataResidencies
     * const platformDataResidency = await prisma.platformDataResidency.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends PlatformDataResidencyCreateManyArgs>(args?: SelectSubset<T, PlatformDataResidencyCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many PlatformDataResidencies and returns the data saved in the database.
     * @param {PlatformDataResidencyCreateManyAndReturnArgs} args - Arguments to create many PlatformDataResidencies.
     * @example
     * // Create many PlatformDataResidencies
     * const platformDataResidency = await prisma.platformDataResidency.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many PlatformDataResidencies and only return the `id`
     * const platformDataResidencyWithIdOnly = await prisma.platformDataResidency.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends PlatformDataResidencyCreateManyAndReturnArgs>(args?: SelectSubset<T, PlatformDataResidencyCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PlatformDataResidencyPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a PlatformDataResidency.
     * @param {PlatformDataResidencyDeleteArgs} args - Arguments to delete one PlatformDataResidency.
     * @example
     * // Delete one PlatformDataResidency
     * const PlatformDataResidency = await prisma.platformDataResidency.delete({
     *   where: {
     *     // ... filter to delete one PlatformDataResidency
     *   }
     * })
     * 
     */
    delete<T extends PlatformDataResidencyDeleteArgs>(args: SelectSubset<T, PlatformDataResidencyDeleteArgs<ExtArgs>>): Prisma__PlatformDataResidencyClient<$Result.GetResult<Prisma.$PlatformDataResidencyPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one PlatformDataResidency.
     * @param {PlatformDataResidencyUpdateArgs} args - Arguments to update one PlatformDataResidency.
     * @example
     * // Update one PlatformDataResidency
     * const platformDataResidency = await prisma.platformDataResidency.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends PlatformDataResidencyUpdateArgs>(args: SelectSubset<T, PlatformDataResidencyUpdateArgs<ExtArgs>>): Prisma__PlatformDataResidencyClient<$Result.GetResult<Prisma.$PlatformDataResidencyPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more PlatformDataResidencies.
     * @param {PlatformDataResidencyDeleteManyArgs} args - Arguments to filter PlatformDataResidencies to delete.
     * @example
     * // Delete a few PlatformDataResidencies
     * const { count } = await prisma.platformDataResidency.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends PlatformDataResidencyDeleteManyArgs>(args?: SelectSubset<T, PlatformDataResidencyDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more PlatformDataResidencies.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformDataResidencyUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many PlatformDataResidencies
     * const platformDataResidency = await prisma.platformDataResidency.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends PlatformDataResidencyUpdateManyArgs>(args: SelectSubset<T, PlatformDataResidencyUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more PlatformDataResidencies and returns the data updated in the database.
     * @param {PlatformDataResidencyUpdateManyAndReturnArgs} args - Arguments to update many PlatformDataResidencies.
     * @example
     * // Update many PlatformDataResidencies
     * const platformDataResidency = await prisma.platformDataResidency.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more PlatformDataResidencies and only return the `id`
     * const platformDataResidencyWithIdOnly = await prisma.platformDataResidency.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends PlatformDataResidencyUpdateManyAndReturnArgs>(args: SelectSubset<T, PlatformDataResidencyUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PlatformDataResidencyPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one PlatformDataResidency.
     * @param {PlatformDataResidencyUpsertArgs} args - Arguments to update or create a PlatformDataResidency.
     * @example
     * // Update or create a PlatformDataResidency
     * const platformDataResidency = await prisma.platformDataResidency.upsert({
     *   create: {
     *     // ... data to create a PlatformDataResidency
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the PlatformDataResidency we want to update
     *   }
     * })
     */
    upsert<T extends PlatformDataResidencyUpsertArgs>(args: SelectSubset<T, PlatformDataResidencyUpsertArgs<ExtArgs>>): Prisma__PlatformDataResidencyClient<$Result.GetResult<Prisma.$PlatformDataResidencyPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of PlatformDataResidencies.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformDataResidencyCountArgs} args - Arguments to filter PlatformDataResidencies to count.
     * @example
     * // Count the number of PlatformDataResidencies
     * const count = await prisma.platformDataResidency.count({
     *   where: {
     *     // ... the filter for the PlatformDataResidencies we want to count
     *   }
     * })
    **/
    count<T extends PlatformDataResidencyCountArgs>(
      args?: Subset<T, PlatformDataResidencyCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], PlatformDataResidencyCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a PlatformDataResidency.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformDataResidencyAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends PlatformDataResidencyAggregateArgs>(args: Subset<T, PlatformDataResidencyAggregateArgs>): Prisma.PrismaPromise<GetPlatformDataResidencyAggregateType<T>>

    /**
     * Group by PlatformDataResidency.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformDataResidencyGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends PlatformDataResidencyGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: PlatformDataResidencyGroupByArgs['orderBy'] }
        : { orderBy?: PlatformDataResidencyGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, PlatformDataResidencyGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetPlatformDataResidencyGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the PlatformDataResidency model
   */
  readonly fields: PlatformDataResidencyFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for PlatformDataResidency.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__PlatformDataResidencyClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    platformTenant<T extends PlatformTenantDefaultArgs<ExtArgs> = {}>(args?: Subset<T, PlatformTenantDefaultArgs<ExtArgs>>): Prisma__PlatformTenantClient<$Result.GetResult<Prisma.$PlatformTenantPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the PlatformDataResidency model
   */
  interface PlatformDataResidencyFieldRefs {
    readonly id: FieldRef<"PlatformDataResidency", 'String'>
    readonly platformTenantId: FieldRef<"PlatformDataResidency", 'String'>
    readonly primaryRegion: FieldRef<"PlatformDataResidency", 'String'>
    readonly backupRegion: FieldRef<"PlatformDataResidency", 'String'>
    readonly complianceJson: FieldRef<"PlatformDataResidency", 'String'>
    readonly createdAt: FieldRef<"PlatformDataResidency", 'DateTime'>
    readonly updatedAt: FieldRef<"PlatformDataResidency", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * PlatformDataResidency findUnique
   */
  export type PlatformDataResidencyFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformDataResidency
     */
    select?: PlatformDataResidencySelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformDataResidency
     */
    omit?: PlatformDataResidencyOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformDataResidencyInclude<ExtArgs> | null
    /**
     * Filter, which PlatformDataResidency to fetch.
     */
    where: PlatformDataResidencyWhereUniqueInput
  }

  /**
   * PlatformDataResidency findUniqueOrThrow
   */
  export type PlatformDataResidencyFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformDataResidency
     */
    select?: PlatformDataResidencySelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformDataResidency
     */
    omit?: PlatformDataResidencyOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformDataResidencyInclude<ExtArgs> | null
    /**
     * Filter, which PlatformDataResidency to fetch.
     */
    where: PlatformDataResidencyWhereUniqueInput
  }

  /**
   * PlatformDataResidency findFirst
   */
  export type PlatformDataResidencyFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformDataResidency
     */
    select?: PlatformDataResidencySelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformDataResidency
     */
    omit?: PlatformDataResidencyOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformDataResidencyInclude<ExtArgs> | null
    /**
     * Filter, which PlatformDataResidency to fetch.
     */
    where?: PlatformDataResidencyWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PlatformDataResidencies to fetch.
     */
    orderBy?: PlatformDataResidencyOrderByWithRelationInput | PlatformDataResidencyOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for PlatformDataResidencies.
     */
    cursor?: PlatformDataResidencyWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PlatformDataResidencies from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PlatformDataResidencies.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of PlatformDataResidencies.
     */
    distinct?: PlatformDataResidencyScalarFieldEnum | PlatformDataResidencyScalarFieldEnum[]
  }

  /**
   * PlatformDataResidency findFirstOrThrow
   */
  export type PlatformDataResidencyFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformDataResidency
     */
    select?: PlatformDataResidencySelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformDataResidency
     */
    omit?: PlatformDataResidencyOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformDataResidencyInclude<ExtArgs> | null
    /**
     * Filter, which PlatformDataResidency to fetch.
     */
    where?: PlatformDataResidencyWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PlatformDataResidencies to fetch.
     */
    orderBy?: PlatformDataResidencyOrderByWithRelationInput | PlatformDataResidencyOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for PlatformDataResidencies.
     */
    cursor?: PlatformDataResidencyWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PlatformDataResidencies from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PlatformDataResidencies.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of PlatformDataResidencies.
     */
    distinct?: PlatformDataResidencyScalarFieldEnum | PlatformDataResidencyScalarFieldEnum[]
  }

  /**
   * PlatformDataResidency findMany
   */
  export type PlatformDataResidencyFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformDataResidency
     */
    select?: PlatformDataResidencySelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformDataResidency
     */
    omit?: PlatformDataResidencyOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformDataResidencyInclude<ExtArgs> | null
    /**
     * Filter, which PlatformDataResidencies to fetch.
     */
    where?: PlatformDataResidencyWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PlatformDataResidencies to fetch.
     */
    orderBy?: PlatformDataResidencyOrderByWithRelationInput | PlatformDataResidencyOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing PlatformDataResidencies.
     */
    cursor?: PlatformDataResidencyWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PlatformDataResidencies from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PlatformDataResidencies.
     */
    skip?: number
    distinct?: PlatformDataResidencyScalarFieldEnum | PlatformDataResidencyScalarFieldEnum[]
  }

  /**
   * PlatformDataResidency create
   */
  export type PlatformDataResidencyCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformDataResidency
     */
    select?: PlatformDataResidencySelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformDataResidency
     */
    omit?: PlatformDataResidencyOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformDataResidencyInclude<ExtArgs> | null
    /**
     * The data needed to create a PlatformDataResidency.
     */
    data: XOR<PlatformDataResidencyCreateInput, PlatformDataResidencyUncheckedCreateInput>
  }

  /**
   * PlatformDataResidency createMany
   */
  export type PlatformDataResidencyCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many PlatformDataResidencies.
     */
    data: PlatformDataResidencyCreateManyInput | PlatformDataResidencyCreateManyInput[]
  }

  /**
   * PlatformDataResidency createManyAndReturn
   */
  export type PlatformDataResidencyCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformDataResidency
     */
    select?: PlatformDataResidencySelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformDataResidency
     */
    omit?: PlatformDataResidencyOmit<ExtArgs> | null
    /**
     * The data used to create many PlatformDataResidencies.
     */
    data: PlatformDataResidencyCreateManyInput | PlatformDataResidencyCreateManyInput[]
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformDataResidencyIncludeCreateManyAndReturn<ExtArgs> | null
  }

  /**
   * PlatformDataResidency update
   */
  export type PlatformDataResidencyUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformDataResidency
     */
    select?: PlatformDataResidencySelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformDataResidency
     */
    omit?: PlatformDataResidencyOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformDataResidencyInclude<ExtArgs> | null
    /**
     * The data needed to update a PlatformDataResidency.
     */
    data: XOR<PlatformDataResidencyUpdateInput, PlatformDataResidencyUncheckedUpdateInput>
    /**
     * Choose, which PlatformDataResidency to update.
     */
    where: PlatformDataResidencyWhereUniqueInput
  }

  /**
   * PlatformDataResidency updateMany
   */
  export type PlatformDataResidencyUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update PlatformDataResidencies.
     */
    data: XOR<PlatformDataResidencyUpdateManyMutationInput, PlatformDataResidencyUncheckedUpdateManyInput>
    /**
     * Filter which PlatformDataResidencies to update
     */
    where?: PlatformDataResidencyWhereInput
    /**
     * Limit how many PlatformDataResidencies to update.
     */
    limit?: number
  }

  /**
   * PlatformDataResidency updateManyAndReturn
   */
  export type PlatformDataResidencyUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformDataResidency
     */
    select?: PlatformDataResidencySelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformDataResidency
     */
    omit?: PlatformDataResidencyOmit<ExtArgs> | null
    /**
     * The data used to update PlatformDataResidencies.
     */
    data: XOR<PlatformDataResidencyUpdateManyMutationInput, PlatformDataResidencyUncheckedUpdateManyInput>
    /**
     * Filter which PlatformDataResidencies to update
     */
    where?: PlatformDataResidencyWhereInput
    /**
     * Limit how many PlatformDataResidencies to update.
     */
    limit?: number
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformDataResidencyIncludeUpdateManyAndReturn<ExtArgs> | null
  }

  /**
   * PlatformDataResidency upsert
   */
  export type PlatformDataResidencyUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformDataResidency
     */
    select?: PlatformDataResidencySelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformDataResidency
     */
    omit?: PlatformDataResidencyOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformDataResidencyInclude<ExtArgs> | null
    /**
     * The filter to search for the PlatformDataResidency to update in case it exists.
     */
    where: PlatformDataResidencyWhereUniqueInput
    /**
     * In case the PlatformDataResidency found by the `where` argument doesn't exist, create a new PlatformDataResidency with this data.
     */
    create: XOR<PlatformDataResidencyCreateInput, PlatformDataResidencyUncheckedCreateInput>
    /**
     * In case the PlatformDataResidency was found with the provided `where` argument, update it with this data.
     */
    update: XOR<PlatformDataResidencyUpdateInput, PlatformDataResidencyUncheckedUpdateInput>
  }

  /**
   * PlatformDataResidency delete
   */
  export type PlatformDataResidencyDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformDataResidency
     */
    select?: PlatformDataResidencySelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformDataResidency
     */
    omit?: PlatformDataResidencyOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformDataResidencyInclude<ExtArgs> | null
    /**
     * Filter which PlatformDataResidency to delete.
     */
    where: PlatformDataResidencyWhereUniqueInput
  }

  /**
   * PlatformDataResidency deleteMany
   */
  export type PlatformDataResidencyDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which PlatformDataResidencies to delete
     */
    where?: PlatformDataResidencyWhereInput
    /**
     * Limit how many PlatformDataResidencies to delete.
     */
    limit?: number
  }

  /**
   * PlatformDataResidency without action
   */
  export type PlatformDataResidencyDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformDataResidency
     */
    select?: PlatformDataResidencySelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformDataResidency
     */
    omit?: PlatformDataResidencyOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformDataResidencyInclude<ExtArgs> | null
  }


  /**
   * Model PlatformUser
   */

  export type AggregatePlatformUser = {
    _count: PlatformUserCountAggregateOutputType | null
    _avg: PlatformUserAvgAggregateOutputType | null
    _sum: PlatformUserSumAggregateOutputType | null
    _min: PlatformUserMinAggregateOutputType | null
    _max: PlatformUserMaxAggregateOutputType | null
  }

  export type PlatformUserAvgAggregateOutputType = {
    tokenVersion: number | null
  }

  export type PlatformUserSumAggregateOutputType = {
    tokenVersion: number | null
  }

  export type PlatformUserMinAggregateOutputType = {
    id: string | null
    email: string | null
    passwordHash: string | null
    name: string | null
    platformTenantId: string | null
    atsUserId: string | null
    hrmsAuthUserId: string | null
    role: string | null
    isActive: boolean | null
    mustChangePassword: boolean | null
    inviteToken: string | null
    inviteTokenExpiry: Date | null
    tokenVersion: number | null
    lastLoginAt: Date | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type PlatformUserMaxAggregateOutputType = {
    id: string | null
    email: string | null
    passwordHash: string | null
    name: string | null
    platformTenantId: string | null
    atsUserId: string | null
    hrmsAuthUserId: string | null
    role: string | null
    isActive: boolean | null
    mustChangePassword: boolean | null
    inviteToken: string | null
    inviteTokenExpiry: Date | null
    tokenVersion: number | null
    lastLoginAt: Date | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type PlatformUserCountAggregateOutputType = {
    id: number
    email: number
    passwordHash: number
    name: number
    platformTenantId: number
    atsUserId: number
    hrmsAuthUserId: number
    role: number
    isActive: number
    mustChangePassword: number
    inviteToken: number
    inviteTokenExpiry: number
    tokenVersion: number
    lastLoginAt: number
    createdAt: number
    updatedAt: number
    _all: number
  }


  export type PlatformUserAvgAggregateInputType = {
    tokenVersion?: true
  }

  export type PlatformUserSumAggregateInputType = {
    tokenVersion?: true
  }

  export type PlatformUserMinAggregateInputType = {
    id?: true
    email?: true
    passwordHash?: true
    name?: true
    platformTenantId?: true
    atsUserId?: true
    hrmsAuthUserId?: true
    role?: true
    isActive?: true
    mustChangePassword?: true
    inviteToken?: true
    inviteTokenExpiry?: true
    tokenVersion?: true
    lastLoginAt?: true
    createdAt?: true
    updatedAt?: true
  }

  export type PlatformUserMaxAggregateInputType = {
    id?: true
    email?: true
    passwordHash?: true
    name?: true
    platformTenantId?: true
    atsUserId?: true
    hrmsAuthUserId?: true
    role?: true
    isActive?: true
    mustChangePassword?: true
    inviteToken?: true
    inviteTokenExpiry?: true
    tokenVersion?: true
    lastLoginAt?: true
    createdAt?: true
    updatedAt?: true
  }

  export type PlatformUserCountAggregateInputType = {
    id?: true
    email?: true
    passwordHash?: true
    name?: true
    platformTenantId?: true
    atsUserId?: true
    hrmsAuthUserId?: true
    role?: true
    isActive?: true
    mustChangePassword?: true
    inviteToken?: true
    inviteTokenExpiry?: true
    tokenVersion?: true
    lastLoginAt?: true
    createdAt?: true
    updatedAt?: true
    _all?: true
  }

  export type PlatformUserAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which PlatformUser to aggregate.
     */
    where?: PlatformUserWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PlatformUsers to fetch.
     */
    orderBy?: PlatformUserOrderByWithRelationInput | PlatformUserOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: PlatformUserWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PlatformUsers from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PlatformUsers.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned PlatformUsers
    **/
    _count?: true | PlatformUserCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to average
    **/
    _avg?: PlatformUserAvgAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to sum
    **/
    _sum?: PlatformUserSumAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: PlatformUserMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: PlatformUserMaxAggregateInputType
  }

  export type GetPlatformUserAggregateType<T extends PlatformUserAggregateArgs> = {
        [P in keyof T & keyof AggregatePlatformUser]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregatePlatformUser[P]>
      : GetScalarType<T[P], AggregatePlatformUser[P]>
  }




  export type PlatformUserGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: PlatformUserWhereInput
    orderBy?: PlatformUserOrderByWithAggregationInput | PlatformUserOrderByWithAggregationInput[]
    by: PlatformUserScalarFieldEnum[] | PlatformUserScalarFieldEnum
    having?: PlatformUserScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: PlatformUserCountAggregateInputType | true
    _avg?: PlatformUserAvgAggregateInputType
    _sum?: PlatformUserSumAggregateInputType
    _min?: PlatformUserMinAggregateInputType
    _max?: PlatformUserMaxAggregateInputType
  }

  export type PlatformUserGroupByOutputType = {
    id: string
    email: string
    passwordHash: string
    name: string
    platformTenantId: string | null
    atsUserId: string | null
    hrmsAuthUserId: string | null
    role: string
    isActive: boolean
    mustChangePassword: boolean
    inviteToken: string | null
    inviteTokenExpiry: Date | null
    tokenVersion: number
    lastLoginAt: Date | null
    createdAt: Date
    updatedAt: Date
    _count: PlatformUserCountAggregateOutputType | null
    _avg: PlatformUserAvgAggregateOutputType | null
    _sum: PlatformUserSumAggregateOutputType | null
    _min: PlatformUserMinAggregateOutputType | null
    _max: PlatformUserMaxAggregateOutputType | null
  }

  type GetPlatformUserGroupByPayload<T extends PlatformUserGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<PlatformUserGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof PlatformUserGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], PlatformUserGroupByOutputType[P]>
            : GetScalarType<T[P], PlatformUserGroupByOutputType[P]>
        }
      >
    >


  export type PlatformUserSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    email?: boolean
    passwordHash?: boolean
    name?: boolean
    platformTenantId?: boolean
    atsUserId?: boolean
    hrmsAuthUserId?: boolean
    role?: boolean
    isActive?: boolean
    mustChangePassword?: boolean
    inviteToken?: boolean
    inviteTokenExpiry?: boolean
    tokenVersion?: boolean
    lastLoginAt?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    platformTenant?: boolean | PlatformUser$platformTenantArgs<ExtArgs>
    sessions?: boolean | PlatformUser$sessionsArgs<ExtArgs>
    _count?: boolean | PlatformUserCountOutputTypeDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["platformUser"]>

  export type PlatformUserSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    email?: boolean
    passwordHash?: boolean
    name?: boolean
    platformTenantId?: boolean
    atsUserId?: boolean
    hrmsAuthUserId?: boolean
    role?: boolean
    isActive?: boolean
    mustChangePassword?: boolean
    inviteToken?: boolean
    inviteTokenExpiry?: boolean
    tokenVersion?: boolean
    lastLoginAt?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    platformTenant?: boolean | PlatformUser$platformTenantArgs<ExtArgs>
  }, ExtArgs["result"]["platformUser"]>

  export type PlatformUserSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    email?: boolean
    passwordHash?: boolean
    name?: boolean
    platformTenantId?: boolean
    atsUserId?: boolean
    hrmsAuthUserId?: boolean
    role?: boolean
    isActive?: boolean
    mustChangePassword?: boolean
    inviteToken?: boolean
    inviteTokenExpiry?: boolean
    tokenVersion?: boolean
    lastLoginAt?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    platformTenant?: boolean | PlatformUser$platformTenantArgs<ExtArgs>
  }, ExtArgs["result"]["platformUser"]>

  export type PlatformUserSelectScalar = {
    id?: boolean
    email?: boolean
    passwordHash?: boolean
    name?: boolean
    platformTenantId?: boolean
    atsUserId?: boolean
    hrmsAuthUserId?: boolean
    role?: boolean
    isActive?: boolean
    mustChangePassword?: boolean
    inviteToken?: boolean
    inviteTokenExpiry?: boolean
    tokenVersion?: boolean
    lastLoginAt?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }

  export type PlatformUserOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "email" | "passwordHash" | "name" | "platformTenantId" | "atsUserId" | "hrmsAuthUserId" | "role" | "isActive" | "mustChangePassword" | "inviteToken" | "inviteTokenExpiry" | "tokenVersion" | "lastLoginAt" | "createdAt" | "updatedAt", ExtArgs["result"]["platformUser"]>
  export type PlatformUserInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    platformTenant?: boolean | PlatformUser$platformTenantArgs<ExtArgs>
    sessions?: boolean | PlatformUser$sessionsArgs<ExtArgs>
    _count?: boolean | PlatformUserCountOutputTypeDefaultArgs<ExtArgs>
  }
  export type PlatformUserIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    platformTenant?: boolean | PlatformUser$platformTenantArgs<ExtArgs>
  }
  export type PlatformUserIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    platformTenant?: boolean | PlatformUser$platformTenantArgs<ExtArgs>
  }

  export type $PlatformUserPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "PlatformUser"
    objects: {
      platformTenant: Prisma.$PlatformTenantPayload<ExtArgs> | null
      sessions: Prisma.$PlatformUserSessionPayload<ExtArgs>[]
    }
    scalars: $Extensions.GetPayloadResult<{
      id: string
      email: string
      passwordHash: string
      name: string
      platformTenantId: string | null
      atsUserId: string | null
      hrmsAuthUserId: string | null
      role: string
      isActive: boolean
      mustChangePassword: boolean
      inviteToken: string | null
      inviteTokenExpiry: Date | null
      tokenVersion: number
      lastLoginAt: Date | null
      createdAt: Date
      updatedAt: Date
    }, ExtArgs["result"]["platformUser"]>
    composites: {}
  }

  type PlatformUserGetPayload<S extends boolean | null | undefined | PlatformUserDefaultArgs> = $Result.GetResult<Prisma.$PlatformUserPayload, S>

  type PlatformUserCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<PlatformUserFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: PlatformUserCountAggregateInputType | true
    }

  export interface PlatformUserDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['PlatformUser'], meta: { name: 'PlatformUser' } }
    /**
     * Find zero or one PlatformUser that matches the filter.
     * @param {PlatformUserFindUniqueArgs} args - Arguments to find a PlatformUser
     * @example
     * // Get one PlatformUser
     * const platformUser = await prisma.platformUser.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends PlatformUserFindUniqueArgs>(args: SelectSubset<T, PlatformUserFindUniqueArgs<ExtArgs>>): Prisma__PlatformUserClient<$Result.GetResult<Prisma.$PlatformUserPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one PlatformUser that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {PlatformUserFindUniqueOrThrowArgs} args - Arguments to find a PlatformUser
     * @example
     * // Get one PlatformUser
     * const platformUser = await prisma.platformUser.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends PlatformUserFindUniqueOrThrowArgs>(args: SelectSubset<T, PlatformUserFindUniqueOrThrowArgs<ExtArgs>>): Prisma__PlatformUserClient<$Result.GetResult<Prisma.$PlatformUserPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first PlatformUser that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformUserFindFirstArgs} args - Arguments to find a PlatformUser
     * @example
     * // Get one PlatformUser
     * const platformUser = await prisma.platformUser.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends PlatformUserFindFirstArgs>(args?: SelectSubset<T, PlatformUserFindFirstArgs<ExtArgs>>): Prisma__PlatformUserClient<$Result.GetResult<Prisma.$PlatformUserPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first PlatformUser that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformUserFindFirstOrThrowArgs} args - Arguments to find a PlatformUser
     * @example
     * // Get one PlatformUser
     * const platformUser = await prisma.platformUser.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends PlatformUserFindFirstOrThrowArgs>(args?: SelectSubset<T, PlatformUserFindFirstOrThrowArgs<ExtArgs>>): Prisma__PlatformUserClient<$Result.GetResult<Prisma.$PlatformUserPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more PlatformUsers that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformUserFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all PlatformUsers
     * const platformUsers = await prisma.platformUser.findMany()
     * 
     * // Get first 10 PlatformUsers
     * const platformUsers = await prisma.platformUser.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const platformUserWithIdOnly = await prisma.platformUser.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends PlatformUserFindManyArgs>(args?: SelectSubset<T, PlatformUserFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PlatformUserPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a PlatformUser.
     * @param {PlatformUserCreateArgs} args - Arguments to create a PlatformUser.
     * @example
     * // Create one PlatformUser
     * const PlatformUser = await prisma.platformUser.create({
     *   data: {
     *     // ... data to create a PlatformUser
     *   }
     * })
     * 
     */
    create<T extends PlatformUserCreateArgs>(args: SelectSubset<T, PlatformUserCreateArgs<ExtArgs>>): Prisma__PlatformUserClient<$Result.GetResult<Prisma.$PlatformUserPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many PlatformUsers.
     * @param {PlatformUserCreateManyArgs} args - Arguments to create many PlatformUsers.
     * @example
     * // Create many PlatformUsers
     * const platformUser = await prisma.platformUser.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends PlatformUserCreateManyArgs>(args?: SelectSubset<T, PlatformUserCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many PlatformUsers and returns the data saved in the database.
     * @param {PlatformUserCreateManyAndReturnArgs} args - Arguments to create many PlatformUsers.
     * @example
     * // Create many PlatformUsers
     * const platformUser = await prisma.platformUser.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many PlatformUsers and only return the `id`
     * const platformUserWithIdOnly = await prisma.platformUser.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends PlatformUserCreateManyAndReturnArgs>(args?: SelectSubset<T, PlatformUserCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PlatformUserPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a PlatformUser.
     * @param {PlatformUserDeleteArgs} args - Arguments to delete one PlatformUser.
     * @example
     * // Delete one PlatformUser
     * const PlatformUser = await prisma.platformUser.delete({
     *   where: {
     *     // ... filter to delete one PlatformUser
     *   }
     * })
     * 
     */
    delete<T extends PlatformUserDeleteArgs>(args: SelectSubset<T, PlatformUserDeleteArgs<ExtArgs>>): Prisma__PlatformUserClient<$Result.GetResult<Prisma.$PlatformUserPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one PlatformUser.
     * @param {PlatformUserUpdateArgs} args - Arguments to update one PlatformUser.
     * @example
     * // Update one PlatformUser
     * const platformUser = await prisma.platformUser.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends PlatformUserUpdateArgs>(args: SelectSubset<T, PlatformUserUpdateArgs<ExtArgs>>): Prisma__PlatformUserClient<$Result.GetResult<Prisma.$PlatformUserPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more PlatformUsers.
     * @param {PlatformUserDeleteManyArgs} args - Arguments to filter PlatformUsers to delete.
     * @example
     * // Delete a few PlatformUsers
     * const { count } = await prisma.platformUser.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends PlatformUserDeleteManyArgs>(args?: SelectSubset<T, PlatformUserDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more PlatformUsers.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformUserUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many PlatformUsers
     * const platformUser = await prisma.platformUser.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends PlatformUserUpdateManyArgs>(args: SelectSubset<T, PlatformUserUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more PlatformUsers and returns the data updated in the database.
     * @param {PlatformUserUpdateManyAndReturnArgs} args - Arguments to update many PlatformUsers.
     * @example
     * // Update many PlatformUsers
     * const platformUser = await prisma.platformUser.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more PlatformUsers and only return the `id`
     * const platformUserWithIdOnly = await prisma.platformUser.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends PlatformUserUpdateManyAndReturnArgs>(args: SelectSubset<T, PlatformUserUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PlatformUserPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one PlatformUser.
     * @param {PlatformUserUpsertArgs} args - Arguments to update or create a PlatformUser.
     * @example
     * // Update or create a PlatformUser
     * const platformUser = await prisma.platformUser.upsert({
     *   create: {
     *     // ... data to create a PlatformUser
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the PlatformUser we want to update
     *   }
     * })
     */
    upsert<T extends PlatformUserUpsertArgs>(args: SelectSubset<T, PlatformUserUpsertArgs<ExtArgs>>): Prisma__PlatformUserClient<$Result.GetResult<Prisma.$PlatformUserPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of PlatformUsers.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformUserCountArgs} args - Arguments to filter PlatformUsers to count.
     * @example
     * // Count the number of PlatformUsers
     * const count = await prisma.platformUser.count({
     *   where: {
     *     // ... the filter for the PlatformUsers we want to count
     *   }
     * })
    **/
    count<T extends PlatformUserCountArgs>(
      args?: Subset<T, PlatformUserCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], PlatformUserCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a PlatformUser.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformUserAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends PlatformUserAggregateArgs>(args: Subset<T, PlatformUserAggregateArgs>): Prisma.PrismaPromise<GetPlatformUserAggregateType<T>>

    /**
     * Group by PlatformUser.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformUserGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends PlatformUserGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: PlatformUserGroupByArgs['orderBy'] }
        : { orderBy?: PlatformUserGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, PlatformUserGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetPlatformUserGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the PlatformUser model
   */
  readonly fields: PlatformUserFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for PlatformUser.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__PlatformUserClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    platformTenant<T extends PlatformUser$platformTenantArgs<ExtArgs> = {}>(args?: Subset<T, PlatformUser$platformTenantArgs<ExtArgs>>): Prisma__PlatformTenantClient<$Result.GetResult<Prisma.$PlatformTenantPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>
    sessions<T extends PlatformUser$sessionsArgs<ExtArgs> = {}>(args?: Subset<T, PlatformUser$sessionsArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PlatformUserSessionPayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the PlatformUser model
   */
  interface PlatformUserFieldRefs {
    readonly id: FieldRef<"PlatformUser", 'String'>
    readonly email: FieldRef<"PlatformUser", 'String'>
    readonly passwordHash: FieldRef<"PlatformUser", 'String'>
    readonly name: FieldRef<"PlatformUser", 'String'>
    readonly platformTenantId: FieldRef<"PlatformUser", 'String'>
    readonly atsUserId: FieldRef<"PlatformUser", 'String'>
    readonly hrmsAuthUserId: FieldRef<"PlatformUser", 'String'>
    readonly role: FieldRef<"PlatformUser", 'String'>
    readonly isActive: FieldRef<"PlatformUser", 'Boolean'>
    readonly mustChangePassword: FieldRef<"PlatformUser", 'Boolean'>
    readonly inviteToken: FieldRef<"PlatformUser", 'String'>
    readonly inviteTokenExpiry: FieldRef<"PlatformUser", 'DateTime'>
    readonly tokenVersion: FieldRef<"PlatformUser", 'Int'>
    readonly lastLoginAt: FieldRef<"PlatformUser", 'DateTime'>
    readonly createdAt: FieldRef<"PlatformUser", 'DateTime'>
    readonly updatedAt: FieldRef<"PlatformUser", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * PlatformUser findUnique
   */
  export type PlatformUserFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformUser
     */
    select?: PlatformUserSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformUser
     */
    omit?: PlatformUserOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformUserInclude<ExtArgs> | null
    /**
     * Filter, which PlatformUser to fetch.
     */
    where: PlatformUserWhereUniqueInput
  }

  /**
   * PlatformUser findUniqueOrThrow
   */
  export type PlatformUserFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformUser
     */
    select?: PlatformUserSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformUser
     */
    omit?: PlatformUserOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformUserInclude<ExtArgs> | null
    /**
     * Filter, which PlatformUser to fetch.
     */
    where: PlatformUserWhereUniqueInput
  }

  /**
   * PlatformUser findFirst
   */
  export type PlatformUserFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformUser
     */
    select?: PlatformUserSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformUser
     */
    omit?: PlatformUserOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformUserInclude<ExtArgs> | null
    /**
     * Filter, which PlatformUser to fetch.
     */
    where?: PlatformUserWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PlatformUsers to fetch.
     */
    orderBy?: PlatformUserOrderByWithRelationInput | PlatformUserOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for PlatformUsers.
     */
    cursor?: PlatformUserWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PlatformUsers from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PlatformUsers.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of PlatformUsers.
     */
    distinct?: PlatformUserScalarFieldEnum | PlatformUserScalarFieldEnum[]
  }

  /**
   * PlatformUser findFirstOrThrow
   */
  export type PlatformUserFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformUser
     */
    select?: PlatformUserSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformUser
     */
    omit?: PlatformUserOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformUserInclude<ExtArgs> | null
    /**
     * Filter, which PlatformUser to fetch.
     */
    where?: PlatformUserWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PlatformUsers to fetch.
     */
    orderBy?: PlatformUserOrderByWithRelationInput | PlatformUserOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for PlatformUsers.
     */
    cursor?: PlatformUserWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PlatformUsers from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PlatformUsers.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of PlatformUsers.
     */
    distinct?: PlatformUserScalarFieldEnum | PlatformUserScalarFieldEnum[]
  }

  /**
   * PlatformUser findMany
   */
  export type PlatformUserFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformUser
     */
    select?: PlatformUserSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformUser
     */
    omit?: PlatformUserOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformUserInclude<ExtArgs> | null
    /**
     * Filter, which PlatformUsers to fetch.
     */
    where?: PlatformUserWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PlatformUsers to fetch.
     */
    orderBy?: PlatformUserOrderByWithRelationInput | PlatformUserOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing PlatformUsers.
     */
    cursor?: PlatformUserWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PlatformUsers from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PlatformUsers.
     */
    skip?: number
    distinct?: PlatformUserScalarFieldEnum | PlatformUserScalarFieldEnum[]
  }

  /**
   * PlatformUser create
   */
  export type PlatformUserCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformUser
     */
    select?: PlatformUserSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformUser
     */
    omit?: PlatformUserOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformUserInclude<ExtArgs> | null
    /**
     * The data needed to create a PlatformUser.
     */
    data: XOR<PlatformUserCreateInput, PlatformUserUncheckedCreateInput>
  }

  /**
   * PlatformUser createMany
   */
  export type PlatformUserCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many PlatformUsers.
     */
    data: PlatformUserCreateManyInput | PlatformUserCreateManyInput[]
  }

  /**
   * PlatformUser createManyAndReturn
   */
  export type PlatformUserCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformUser
     */
    select?: PlatformUserSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformUser
     */
    omit?: PlatformUserOmit<ExtArgs> | null
    /**
     * The data used to create many PlatformUsers.
     */
    data: PlatformUserCreateManyInput | PlatformUserCreateManyInput[]
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformUserIncludeCreateManyAndReturn<ExtArgs> | null
  }

  /**
   * PlatformUser update
   */
  export type PlatformUserUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformUser
     */
    select?: PlatformUserSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformUser
     */
    omit?: PlatformUserOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformUserInclude<ExtArgs> | null
    /**
     * The data needed to update a PlatformUser.
     */
    data: XOR<PlatformUserUpdateInput, PlatformUserUncheckedUpdateInput>
    /**
     * Choose, which PlatformUser to update.
     */
    where: PlatformUserWhereUniqueInput
  }

  /**
   * PlatformUser updateMany
   */
  export type PlatformUserUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update PlatformUsers.
     */
    data: XOR<PlatformUserUpdateManyMutationInput, PlatformUserUncheckedUpdateManyInput>
    /**
     * Filter which PlatformUsers to update
     */
    where?: PlatformUserWhereInput
    /**
     * Limit how many PlatformUsers to update.
     */
    limit?: number
  }

  /**
   * PlatformUser updateManyAndReturn
   */
  export type PlatformUserUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformUser
     */
    select?: PlatformUserSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformUser
     */
    omit?: PlatformUserOmit<ExtArgs> | null
    /**
     * The data used to update PlatformUsers.
     */
    data: XOR<PlatformUserUpdateManyMutationInput, PlatformUserUncheckedUpdateManyInput>
    /**
     * Filter which PlatformUsers to update
     */
    where?: PlatformUserWhereInput
    /**
     * Limit how many PlatformUsers to update.
     */
    limit?: number
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformUserIncludeUpdateManyAndReturn<ExtArgs> | null
  }

  /**
   * PlatformUser upsert
   */
  export type PlatformUserUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformUser
     */
    select?: PlatformUserSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformUser
     */
    omit?: PlatformUserOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformUserInclude<ExtArgs> | null
    /**
     * The filter to search for the PlatformUser to update in case it exists.
     */
    where: PlatformUserWhereUniqueInput
    /**
     * In case the PlatformUser found by the `where` argument doesn't exist, create a new PlatformUser with this data.
     */
    create: XOR<PlatformUserCreateInput, PlatformUserUncheckedCreateInput>
    /**
     * In case the PlatformUser was found with the provided `where` argument, update it with this data.
     */
    update: XOR<PlatformUserUpdateInput, PlatformUserUncheckedUpdateInput>
  }

  /**
   * PlatformUser delete
   */
  export type PlatformUserDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformUser
     */
    select?: PlatformUserSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformUser
     */
    omit?: PlatformUserOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformUserInclude<ExtArgs> | null
    /**
     * Filter which PlatformUser to delete.
     */
    where: PlatformUserWhereUniqueInput
  }

  /**
   * PlatformUser deleteMany
   */
  export type PlatformUserDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which PlatformUsers to delete
     */
    where?: PlatformUserWhereInput
    /**
     * Limit how many PlatformUsers to delete.
     */
    limit?: number
  }

  /**
   * PlatformUser.platformTenant
   */
  export type PlatformUser$platformTenantArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformTenant
     */
    select?: PlatformTenantSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformTenant
     */
    omit?: PlatformTenantOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformTenantInclude<ExtArgs> | null
    where?: PlatformTenantWhereInput
  }

  /**
   * PlatformUser.sessions
   */
  export type PlatformUser$sessionsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformUserSession
     */
    select?: PlatformUserSessionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformUserSession
     */
    omit?: PlatformUserSessionOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformUserSessionInclude<ExtArgs> | null
    where?: PlatformUserSessionWhereInput
    orderBy?: PlatformUserSessionOrderByWithRelationInput | PlatformUserSessionOrderByWithRelationInput[]
    cursor?: PlatformUserSessionWhereUniqueInput
    take?: number
    skip?: number
    distinct?: PlatformUserSessionScalarFieldEnum | PlatformUserSessionScalarFieldEnum[]
  }

  /**
   * PlatformUser without action
   */
  export type PlatformUserDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformUser
     */
    select?: PlatformUserSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformUser
     */
    omit?: PlatformUserOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformUserInclude<ExtArgs> | null
  }


  /**
   * Model PlatformUserSession
   */

  export type AggregatePlatformUserSession = {
    _count: PlatformUserSessionCountAggregateOutputType | null
    _min: PlatformUserSessionMinAggregateOutputType | null
    _max: PlatformUserSessionMaxAggregateOutputType | null
  }

  export type PlatformUserSessionMinAggregateOutputType = {
    id: string | null
    userId: string | null
    ipAddress: string | null
    userAgent: string | null
    createdAt: Date | null
    lastSeenAt: Date | null
    expiresAt: Date | null
    revokedAt: Date | null
  }

  export type PlatformUserSessionMaxAggregateOutputType = {
    id: string | null
    userId: string | null
    ipAddress: string | null
    userAgent: string | null
    createdAt: Date | null
    lastSeenAt: Date | null
    expiresAt: Date | null
    revokedAt: Date | null
  }

  export type PlatformUserSessionCountAggregateOutputType = {
    id: number
    userId: number
    ipAddress: number
    userAgent: number
    createdAt: number
    lastSeenAt: number
    expiresAt: number
    revokedAt: number
    _all: number
  }


  export type PlatformUserSessionMinAggregateInputType = {
    id?: true
    userId?: true
    ipAddress?: true
    userAgent?: true
    createdAt?: true
    lastSeenAt?: true
    expiresAt?: true
    revokedAt?: true
  }

  export type PlatformUserSessionMaxAggregateInputType = {
    id?: true
    userId?: true
    ipAddress?: true
    userAgent?: true
    createdAt?: true
    lastSeenAt?: true
    expiresAt?: true
    revokedAt?: true
  }

  export type PlatformUserSessionCountAggregateInputType = {
    id?: true
    userId?: true
    ipAddress?: true
    userAgent?: true
    createdAt?: true
    lastSeenAt?: true
    expiresAt?: true
    revokedAt?: true
    _all?: true
  }

  export type PlatformUserSessionAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which PlatformUserSession to aggregate.
     */
    where?: PlatformUserSessionWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PlatformUserSessions to fetch.
     */
    orderBy?: PlatformUserSessionOrderByWithRelationInput | PlatformUserSessionOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: PlatformUserSessionWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PlatformUserSessions from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PlatformUserSessions.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned PlatformUserSessions
    **/
    _count?: true | PlatformUserSessionCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: PlatformUserSessionMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: PlatformUserSessionMaxAggregateInputType
  }

  export type GetPlatformUserSessionAggregateType<T extends PlatformUserSessionAggregateArgs> = {
        [P in keyof T & keyof AggregatePlatformUserSession]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregatePlatformUserSession[P]>
      : GetScalarType<T[P], AggregatePlatformUserSession[P]>
  }




  export type PlatformUserSessionGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: PlatformUserSessionWhereInput
    orderBy?: PlatformUserSessionOrderByWithAggregationInput | PlatformUserSessionOrderByWithAggregationInput[]
    by: PlatformUserSessionScalarFieldEnum[] | PlatformUserSessionScalarFieldEnum
    having?: PlatformUserSessionScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: PlatformUserSessionCountAggregateInputType | true
    _min?: PlatformUserSessionMinAggregateInputType
    _max?: PlatformUserSessionMaxAggregateInputType
  }

  export type PlatformUserSessionGroupByOutputType = {
    id: string
    userId: string
    ipAddress: string | null
    userAgent: string | null
    createdAt: Date
    lastSeenAt: Date
    expiresAt: Date
    revokedAt: Date | null
    _count: PlatformUserSessionCountAggregateOutputType | null
    _min: PlatformUserSessionMinAggregateOutputType | null
    _max: PlatformUserSessionMaxAggregateOutputType | null
  }

  type GetPlatformUserSessionGroupByPayload<T extends PlatformUserSessionGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<PlatformUserSessionGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof PlatformUserSessionGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], PlatformUserSessionGroupByOutputType[P]>
            : GetScalarType<T[P], PlatformUserSessionGroupByOutputType[P]>
        }
      >
    >


  export type PlatformUserSessionSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    userId?: boolean
    ipAddress?: boolean
    userAgent?: boolean
    createdAt?: boolean
    lastSeenAt?: boolean
    expiresAt?: boolean
    revokedAt?: boolean
    user?: boolean | PlatformUserDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["platformUserSession"]>

  export type PlatformUserSessionSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    userId?: boolean
    ipAddress?: boolean
    userAgent?: boolean
    createdAt?: boolean
    lastSeenAt?: boolean
    expiresAt?: boolean
    revokedAt?: boolean
    user?: boolean | PlatformUserDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["platformUserSession"]>

  export type PlatformUserSessionSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    userId?: boolean
    ipAddress?: boolean
    userAgent?: boolean
    createdAt?: boolean
    lastSeenAt?: boolean
    expiresAt?: boolean
    revokedAt?: boolean
    user?: boolean | PlatformUserDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["platformUserSession"]>

  export type PlatformUserSessionSelectScalar = {
    id?: boolean
    userId?: boolean
    ipAddress?: boolean
    userAgent?: boolean
    createdAt?: boolean
    lastSeenAt?: boolean
    expiresAt?: boolean
    revokedAt?: boolean
  }

  export type PlatformUserSessionOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "userId" | "ipAddress" | "userAgent" | "createdAt" | "lastSeenAt" | "expiresAt" | "revokedAt", ExtArgs["result"]["platformUserSession"]>
  export type PlatformUserSessionInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    user?: boolean | PlatformUserDefaultArgs<ExtArgs>
  }
  export type PlatformUserSessionIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    user?: boolean | PlatformUserDefaultArgs<ExtArgs>
  }
  export type PlatformUserSessionIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    user?: boolean | PlatformUserDefaultArgs<ExtArgs>
  }

  export type $PlatformUserSessionPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "PlatformUserSession"
    objects: {
      user: Prisma.$PlatformUserPayload<ExtArgs>
    }
    scalars: $Extensions.GetPayloadResult<{
      id: string
      userId: string
      ipAddress: string | null
      userAgent: string | null
      createdAt: Date
      lastSeenAt: Date
      expiresAt: Date
      revokedAt: Date | null
    }, ExtArgs["result"]["platformUserSession"]>
    composites: {}
  }

  type PlatformUserSessionGetPayload<S extends boolean | null | undefined | PlatformUserSessionDefaultArgs> = $Result.GetResult<Prisma.$PlatformUserSessionPayload, S>

  type PlatformUserSessionCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<PlatformUserSessionFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: PlatformUserSessionCountAggregateInputType | true
    }

  export interface PlatformUserSessionDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['PlatformUserSession'], meta: { name: 'PlatformUserSession' } }
    /**
     * Find zero or one PlatformUserSession that matches the filter.
     * @param {PlatformUserSessionFindUniqueArgs} args - Arguments to find a PlatformUserSession
     * @example
     * // Get one PlatformUserSession
     * const platformUserSession = await prisma.platformUserSession.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends PlatformUserSessionFindUniqueArgs>(args: SelectSubset<T, PlatformUserSessionFindUniqueArgs<ExtArgs>>): Prisma__PlatformUserSessionClient<$Result.GetResult<Prisma.$PlatformUserSessionPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one PlatformUserSession that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {PlatformUserSessionFindUniqueOrThrowArgs} args - Arguments to find a PlatformUserSession
     * @example
     * // Get one PlatformUserSession
     * const platformUserSession = await prisma.platformUserSession.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends PlatformUserSessionFindUniqueOrThrowArgs>(args: SelectSubset<T, PlatformUserSessionFindUniqueOrThrowArgs<ExtArgs>>): Prisma__PlatformUserSessionClient<$Result.GetResult<Prisma.$PlatformUserSessionPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first PlatformUserSession that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformUserSessionFindFirstArgs} args - Arguments to find a PlatformUserSession
     * @example
     * // Get one PlatformUserSession
     * const platformUserSession = await prisma.platformUserSession.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends PlatformUserSessionFindFirstArgs>(args?: SelectSubset<T, PlatformUserSessionFindFirstArgs<ExtArgs>>): Prisma__PlatformUserSessionClient<$Result.GetResult<Prisma.$PlatformUserSessionPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first PlatformUserSession that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformUserSessionFindFirstOrThrowArgs} args - Arguments to find a PlatformUserSession
     * @example
     * // Get one PlatformUserSession
     * const platformUserSession = await prisma.platformUserSession.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends PlatformUserSessionFindFirstOrThrowArgs>(args?: SelectSubset<T, PlatformUserSessionFindFirstOrThrowArgs<ExtArgs>>): Prisma__PlatformUserSessionClient<$Result.GetResult<Prisma.$PlatformUserSessionPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more PlatformUserSessions that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformUserSessionFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all PlatformUserSessions
     * const platformUserSessions = await prisma.platformUserSession.findMany()
     * 
     * // Get first 10 PlatformUserSessions
     * const platformUserSessions = await prisma.platformUserSession.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const platformUserSessionWithIdOnly = await prisma.platformUserSession.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends PlatformUserSessionFindManyArgs>(args?: SelectSubset<T, PlatformUserSessionFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PlatformUserSessionPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a PlatformUserSession.
     * @param {PlatformUserSessionCreateArgs} args - Arguments to create a PlatformUserSession.
     * @example
     * // Create one PlatformUserSession
     * const PlatformUserSession = await prisma.platformUserSession.create({
     *   data: {
     *     // ... data to create a PlatformUserSession
     *   }
     * })
     * 
     */
    create<T extends PlatformUserSessionCreateArgs>(args: SelectSubset<T, PlatformUserSessionCreateArgs<ExtArgs>>): Prisma__PlatformUserSessionClient<$Result.GetResult<Prisma.$PlatformUserSessionPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many PlatformUserSessions.
     * @param {PlatformUserSessionCreateManyArgs} args - Arguments to create many PlatformUserSessions.
     * @example
     * // Create many PlatformUserSessions
     * const platformUserSession = await prisma.platformUserSession.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends PlatformUserSessionCreateManyArgs>(args?: SelectSubset<T, PlatformUserSessionCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many PlatformUserSessions and returns the data saved in the database.
     * @param {PlatformUserSessionCreateManyAndReturnArgs} args - Arguments to create many PlatformUserSessions.
     * @example
     * // Create many PlatformUserSessions
     * const platformUserSession = await prisma.platformUserSession.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many PlatformUserSessions and only return the `id`
     * const platformUserSessionWithIdOnly = await prisma.platformUserSession.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends PlatformUserSessionCreateManyAndReturnArgs>(args?: SelectSubset<T, PlatformUserSessionCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PlatformUserSessionPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a PlatformUserSession.
     * @param {PlatformUserSessionDeleteArgs} args - Arguments to delete one PlatformUserSession.
     * @example
     * // Delete one PlatformUserSession
     * const PlatformUserSession = await prisma.platformUserSession.delete({
     *   where: {
     *     // ... filter to delete one PlatformUserSession
     *   }
     * })
     * 
     */
    delete<T extends PlatformUserSessionDeleteArgs>(args: SelectSubset<T, PlatformUserSessionDeleteArgs<ExtArgs>>): Prisma__PlatformUserSessionClient<$Result.GetResult<Prisma.$PlatformUserSessionPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one PlatformUserSession.
     * @param {PlatformUserSessionUpdateArgs} args - Arguments to update one PlatformUserSession.
     * @example
     * // Update one PlatformUserSession
     * const platformUserSession = await prisma.platformUserSession.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends PlatformUserSessionUpdateArgs>(args: SelectSubset<T, PlatformUserSessionUpdateArgs<ExtArgs>>): Prisma__PlatformUserSessionClient<$Result.GetResult<Prisma.$PlatformUserSessionPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more PlatformUserSessions.
     * @param {PlatformUserSessionDeleteManyArgs} args - Arguments to filter PlatformUserSessions to delete.
     * @example
     * // Delete a few PlatformUserSessions
     * const { count } = await prisma.platformUserSession.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends PlatformUserSessionDeleteManyArgs>(args?: SelectSubset<T, PlatformUserSessionDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more PlatformUserSessions.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformUserSessionUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many PlatformUserSessions
     * const platformUserSession = await prisma.platformUserSession.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends PlatformUserSessionUpdateManyArgs>(args: SelectSubset<T, PlatformUserSessionUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more PlatformUserSessions and returns the data updated in the database.
     * @param {PlatformUserSessionUpdateManyAndReturnArgs} args - Arguments to update many PlatformUserSessions.
     * @example
     * // Update many PlatformUserSessions
     * const platformUserSession = await prisma.platformUserSession.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more PlatformUserSessions and only return the `id`
     * const platformUserSessionWithIdOnly = await prisma.platformUserSession.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends PlatformUserSessionUpdateManyAndReturnArgs>(args: SelectSubset<T, PlatformUserSessionUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PlatformUserSessionPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one PlatformUserSession.
     * @param {PlatformUserSessionUpsertArgs} args - Arguments to update or create a PlatformUserSession.
     * @example
     * // Update or create a PlatformUserSession
     * const platformUserSession = await prisma.platformUserSession.upsert({
     *   create: {
     *     // ... data to create a PlatformUserSession
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the PlatformUserSession we want to update
     *   }
     * })
     */
    upsert<T extends PlatformUserSessionUpsertArgs>(args: SelectSubset<T, PlatformUserSessionUpsertArgs<ExtArgs>>): Prisma__PlatformUserSessionClient<$Result.GetResult<Prisma.$PlatformUserSessionPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of PlatformUserSessions.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformUserSessionCountArgs} args - Arguments to filter PlatformUserSessions to count.
     * @example
     * // Count the number of PlatformUserSessions
     * const count = await prisma.platformUserSession.count({
     *   where: {
     *     // ... the filter for the PlatformUserSessions we want to count
     *   }
     * })
    **/
    count<T extends PlatformUserSessionCountArgs>(
      args?: Subset<T, PlatformUserSessionCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], PlatformUserSessionCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a PlatformUserSession.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformUserSessionAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends PlatformUserSessionAggregateArgs>(args: Subset<T, PlatformUserSessionAggregateArgs>): Prisma.PrismaPromise<GetPlatformUserSessionAggregateType<T>>

    /**
     * Group by PlatformUserSession.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformUserSessionGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends PlatformUserSessionGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: PlatformUserSessionGroupByArgs['orderBy'] }
        : { orderBy?: PlatformUserSessionGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, PlatformUserSessionGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetPlatformUserSessionGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the PlatformUserSession model
   */
  readonly fields: PlatformUserSessionFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for PlatformUserSession.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__PlatformUserSessionClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    user<T extends PlatformUserDefaultArgs<ExtArgs> = {}>(args?: Subset<T, PlatformUserDefaultArgs<ExtArgs>>): Prisma__PlatformUserClient<$Result.GetResult<Prisma.$PlatformUserPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the PlatformUserSession model
   */
  interface PlatformUserSessionFieldRefs {
    readonly id: FieldRef<"PlatformUserSession", 'String'>
    readonly userId: FieldRef<"PlatformUserSession", 'String'>
    readonly ipAddress: FieldRef<"PlatformUserSession", 'String'>
    readonly userAgent: FieldRef<"PlatformUserSession", 'String'>
    readonly createdAt: FieldRef<"PlatformUserSession", 'DateTime'>
    readonly lastSeenAt: FieldRef<"PlatformUserSession", 'DateTime'>
    readonly expiresAt: FieldRef<"PlatformUserSession", 'DateTime'>
    readonly revokedAt: FieldRef<"PlatformUserSession", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * PlatformUserSession findUnique
   */
  export type PlatformUserSessionFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformUserSession
     */
    select?: PlatformUserSessionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformUserSession
     */
    omit?: PlatformUserSessionOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformUserSessionInclude<ExtArgs> | null
    /**
     * Filter, which PlatformUserSession to fetch.
     */
    where: PlatformUserSessionWhereUniqueInput
  }

  /**
   * PlatformUserSession findUniqueOrThrow
   */
  export type PlatformUserSessionFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformUserSession
     */
    select?: PlatformUserSessionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformUserSession
     */
    omit?: PlatformUserSessionOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformUserSessionInclude<ExtArgs> | null
    /**
     * Filter, which PlatformUserSession to fetch.
     */
    where: PlatformUserSessionWhereUniqueInput
  }

  /**
   * PlatformUserSession findFirst
   */
  export type PlatformUserSessionFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformUserSession
     */
    select?: PlatformUserSessionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformUserSession
     */
    omit?: PlatformUserSessionOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformUserSessionInclude<ExtArgs> | null
    /**
     * Filter, which PlatformUserSession to fetch.
     */
    where?: PlatformUserSessionWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PlatformUserSessions to fetch.
     */
    orderBy?: PlatformUserSessionOrderByWithRelationInput | PlatformUserSessionOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for PlatformUserSessions.
     */
    cursor?: PlatformUserSessionWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PlatformUserSessions from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PlatformUserSessions.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of PlatformUserSessions.
     */
    distinct?: PlatformUserSessionScalarFieldEnum | PlatformUserSessionScalarFieldEnum[]
  }

  /**
   * PlatformUserSession findFirstOrThrow
   */
  export type PlatformUserSessionFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformUserSession
     */
    select?: PlatformUserSessionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformUserSession
     */
    omit?: PlatformUserSessionOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformUserSessionInclude<ExtArgs> | null
    /**
     * Filter, which PlatformUserSession to fetch.
     */
    where?: PlatformUserSessionWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PlatformUserSessions to fetch.
     */
    orderBy?: PlatformUserSessionOrderByWithRelationInput | PlatformUserSessionOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for PlatformUserSessions.
     */
    cursor?: PlatformUserSessionWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PlatformUserSessions from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PlatformUserSessions.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of PlatformUserSessions.
     */
    distinct?: PlatformUserSessionScalarFieldEnum | PlatformUserSessionScalarFieldEnum[]
  }

  /**
   * PlatformUserSession findMany
   */
  export type PlatformUserSessionFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformUserSession
     */
    select?: PlatformUserSessionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformUserSession
     */
    omit?: PlatformUserSessionOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformUserSessionInclude<ExtArgs> | null
    /**
     * Filter, which PlatformUserSessions to fetch.
     */
    where?: PlatformUserSessionWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PlatformUserSessions to fetch.
     */
    orderBy?: PlatformUserSessionOrderByWithRelationInput | PlatformUserSessionOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing PlatformUserSessions.
     */
    cursor?: PlatformUserSessionWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PlatformUserSessions from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PlatformUserSessions.
     */
    skip?: number
    distinct?: PlatformUserSessionScalarFieldEnum | PlatformUserSessionScalarFieldEnum[]
  }

  /**
   * PlatformUserSession create
   */
  export type PlatformUserSessionCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformUserSession
     */
    select?: PlatformUserSessionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformUserSession
     */
    omit?: PlatformUserSessionOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformUserSessionInclude<ExtArgs> | null
    /**
     * The data needed to create a PlatformUserSession.
     */
    data: XOR<PlatformUserSessionCreateInput, PlatformUserSessionUncheckedCreateInput>
  }

  /**
   * PlatformUserSession createMany
   */
  export type PlatformUserSessionCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many PlatformUserSessions.
     */
    data: PlatformUserSessionCreateManyInput | PlatformUserSessionCreateManyInput[]
  }

  /**
   * PlatformUserSession createManyAndReturn
   */
  export type PlatformUserSessionCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformUserSession
     */
    select?: PlatformUserSessionSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformUserSession
     */
    omit?: PlatformUserSessionOmit<ExtArgs> | null
    /**
     * The data used to create many PlatformUserSessions.
     */
    data: PlatformUserSessionCreateManyInput | PlatformUserSessionCreateManyInput[]
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformUserSessionIncludeCreateManyAndReturn<ExtArgs> | null
  }

  /**
   * PlatformUserSession update
   */
  export type PlatformUserSessionUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformUserSession
     */
    select?: PlatformUserSessionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformUserSession
     */
    omit?: PlatformUserSessionOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformUserSessionInclude<ExtArgs> | null
    /**
     * The data needed to update a PlatformUserSession.
     */
    data: XOR<PlatformUserSessionUpdateInput, PlatformUserSessionUncheckedUpdateInput>
    /**
     * Choose, which PlatformUserSession to update.
     */
    where: PlatformUserSessionWhereUniqueInput
  }

  /**
   * PlatformUserSession updateMany
   */
  export type PlatformUserSessionUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update PlatformUserSessions.
     */
    data: XOR<PlatformUserSessionUpdateManyMutationInput, PlatformUserSessionUncheckedUpdateManyInput>
    /**
     * Filter which PlatformUserSessions to update
     */
    where?: PlatformUserSessionWhereInput
    /**
     * Limit how many PlatformUserSessions to update.
     */
    limit?: number
  }

  /**
   * PlatformUserSession updateManyAndReturn
   */
  export type PlatformUserSessionUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformUserSession
     */
    select?: PlatformUserSessionSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformUserSession
     */
    omit?: PlatformUserSessionOmit<ExtArgs> | null
    /**
     * The data used to update PlatformUserSessions.
     */
    data: XOR<PlatformUserSessionUpdateManyMutationInput, PlatformUserSessionUncheckedUpdateManyInput>
    /**
     * Filter which PlatformUserSessions to update
     */
    where?: PlatformUserSessionWhereInput
    /**
     * Limit how many PlatformUserSessions to update.
     */
    limit?: number
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformUserSessionIncludeUpdateManyAndReturn<ExtArgs> | null
  }

  /**
   * PlatformUserSession upsert
   */
  export type PlatformUserSessionUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformUserSession
     */
    select?: PlatformUserSessionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformUserSession
     */
    omit?: PlatformUserSessionOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformUserSessionInclude<ExtArgs> | null
    /**
     * The filter to search for the PlatformUserSession to update in case it exists.
     */
    where: PlatformUserSessionWhereUniqueInput
    /**
     * In case the PlatformUserSession found by the `where` argument doesn't exist, create a new PlatformUserSession with this data.
     */
    create: XOR<PlatformUserSessionCreateInput, PlatformUserSessionUncheckedCreateInput>
    /**
     * In case the PlatformUserSession was found with the provided `where` argument, update it with this data.
     */
    update: XOR<PlatformUserSessionUpdateInput, PlatformUserSessionUncheckedUpdateInput>
  }

  /**
   * PlatformUserSession delete
   */
  export type PlatformUserSessionDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformUserSession
     */
    select?: PlatformUserSessionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformUserSession
     */
    omit?: PlatformUserSessionOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformUserSessionInclude<ExtArgs> | null
    /**
     * Filter which PlatformUserSession to delete.
     */
    where: PlatformUserSessionWhereUniqueInput
  }

  /**
   * PlatformUserSession deleteMany
   */
  export type PlatformUserSessionDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which PlatformUserSessions to delete
     */
    where?: PlatformUserSessionWhereInput
    /**
     * Limit how many PlatformUserSessions to delete.
     */
    limit?: number
  }

  /**
   * PlatformUserSession without action
   */
  export type PlatformUserSessionDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformUserSession
     */
    select?: PlatformUserSessionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformUserSession
     */
    omit?: PlatformUserSessionOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformUserSessionInclude<ExtArgs> | null
  }


  /**
   * Model PlatformIpAllowlist
   */

  export type AggregatePlatformIpAllowlist = {
    _count: PlatformIpAllowlistCountAggregateOutputType | null
    _min: PlatformIpAllowlistMinAggregateOutputType | null
    _max: PlatformIpAllowlistMaxAggregateOutputType | null
  }

  export type PlatformIpAllowlistMinAggregateOutputType = {
    id: string | null
    platformTenantId: string | null
    cidr: string | null
    label: string | null
    createdBy: string | null
    createdAt: Date | null
  }

  export type PlatformIpAllowlistMaxAggregateOutputType = {
    id: string | null
    platformTenantId: string | null
    cidr: string | null
    label: string | null
    createdBy: string | null
    createdAt: Date | null
  }

  export type PlatformIpAllowlistCountAggregateOutputType = {
    id: number
    platformTenantId: number
    cidr: number
    label: number
    createdBy: number
    createdAt: number
    _all: number
  }


  export type PlatformIpAllowlistMinAggregateInputType = {
    id?: true
    platformTenantId?: true
    cidr?: true
    label?: true
    createdBy?: true
    createdAt?: true
  }

  export type PlatformIpAllowlistMaxAggregateInputType = {
    id?: true
    platformTenantId?: true
    cidr?: true
    label?: true
    createdBy?: true
    createdAt?: true
  }

  export type PlatformIpAllowlistCountAggregateInputType = {
    id?: true
    platformTenantId?: true
    cidr?: true
    label?: true
    createdBy?: true
    createdAt?: true
    _all?: true
  }

  export type PlatformIpAllowlistAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which PlatformIpAllowlist to aggregate.
     */
    where?: PlatformIpAllowlistWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PlatformIpAllowlists to fetch.
     */
    orderBy?: PlatformIpAllowlistOrderByWithRelationInput | PlatformIpAllowlistOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: PlatformIpAllowlistWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PlatformIpAllowlists from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PlatformIpAllowlists.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned PlatformIpAllowlists
    **/
    _count?: true | PlatformIpAllowlistCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: PlatformIpAllowlistMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: PlatformIpAllowlistMaxAggregateInputType
  }

  export type GetPlatformIpAllowlistAggregateType<T extends PlatformIpAllowlistAggregateArgs> = {
        [P in keyof T & keyof AggregatePlatformIpAllowlist]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregatePlatformIpAllowlist[P]>
      : GetScalarType<T[P], AggregatePlatformIpAllowlist[P]>
  }




  export type PlatformIpAllowlistGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: PlatformIpAllowlistWhereInput
    orderBy?: PlatformIpAllowlistOrderByWithAggregationInput | PlatformIpAllowlistOrderByWithAggregationInput[]
    by: PlatformIpAllowlistScalarFieldEnum[] | PlatformIpAllowlistScalarFieldEnum
    having?: PlatformIpAllowlistScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: PlatformIpAllowlistCountAggregateInputType | true
    _min?: PlatformIpAllowlistMinAggregateInputType
    _max?: PlatformIpAllowlistMaxAggregateInputType
  }

  export type PlatformIpAllowlistGroupByOutputType = {
    id: string
    platformTenantId: string
    cidr: string
    label: string | null
    createdBy: string | null
    createdAt: Date
    _count: PlatformIpAllowlistCountAggregateOutputType | null
    _min: PlatformIpAllowlistMinAggregateOutputType | null
    _max: PlatformIpAllowlistMaxAggregateOutputType | null
  }

  type GetPlatformIpAllowlistGroupByPayload<T extends PlatformIpAllowlistGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<PlatformIpAllowlistGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof PlatformIpAllowlistGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], PlatformIpAllowlistGroupByOutputType[P]>
            : GetScalarType<T[P], PlatformIpAllowlistGroupByOutputType[P]>
        }
      >
    >


  export type PlatformIpAllowlistSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    platformTenantId?: boolean
    cidr?: boolean
    label?: boolean
    createdBy?: boolean
    createdAt?: boolean
    platformTenant?: boolean | PlatformTenantDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["platformIpAllowlist"]>

  export type PlatformIpAllowlistSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    platformTenantId?: boolean
    cidr?: boolean
    label?: boolean
    createdBy?: boolean
    createdAt?: boolean
    platformTenant?: boolean | PlatformTenantDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["platformIpAllowlist"]>

  export type PlatformIpAllowlistSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    platformTenantId?: boolean
    cidr?: boolean
    label?: boolean
    createdBy?: boolean
    createdAt?: boolean
    platformTenant?: boolean | PlatformTenantDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["platformIpAllowlist"]>

  export type PlatformIpAllowlistSelectScalar = {
    id?: boolean
    platformTenantId?: boolean
    cidr?: boolean
    label?: boolean
    createdBy?: boolean
    createdAt?: boolean
  }

  export type PlatformIpAllowlistOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "platformTenantId" | "cidr" | "label" | "createdBy" | "createdAt", ExtArgs["result"]["platformIpAllowlist"]>
  export type PlatformIpAllowlistInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    platformTenant?: boolean | PlatformTenantDefaultArgs<ExtArgs>
  }
  export type PlatformIpAllowlistIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    platformTenant?: boolean | PlatformTenantDefaultArgs<ExtArgs>
  }
  export type PlatformIpAllowlistIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    platformTenant?: boolean | PlatformTenantDefaultArgs<ExtArgs>
  }

  export type $PlatformIpAllowlistPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "PlatformIpAllowlist"
    objects: {
      platformTenant: Prisma.$PlatformTenantPayload<ExtArgs>
    }
    scalars: $Extensions.GetPayloadResult<{
      id: string
      platformTenantId: string
      cidr: string
      label: string | null
      createdBy: string | null
      createdAt: Date
    }, ExtArgs["result"]["platformIpAllowlist"]>
    composites: {}
  }

  type PlatformIpAllowlistGetPayload<S extends boolean | null | undefined | PlatformIpAllowlistDefaultArgs> = $Result.GetResult<Prisma.$PlatformIpAllowlistPayload, S>

  type PlatformIpAllowlistCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<PlatformIpAllowlistFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: PlatformIpAllowlistCountAggregateInputType | true
    }

  export interface PlatformIpAllowlistDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['PlatformIpAllowlist'], meta: { name: 'PlatformIpAllowlist' } }
    /**
     * Find zero or one PlatformIpAllowlist that matches the filter.
     * @param {PlatformIpAllowlistFindUniqueArgs} args - Arguments to find a PlatformIpAllowlist
     * @example
     * // Get one PlatformIpAllowlist
     * const platformIpAllowlist = await prisma.platformIpAllowlist.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends PlatformIpAllowlistFindUniqueArgs>(args: SelectSubset<T, PlatformIpAllowlistFindUniqueArgs<ExtArgs>>): Prisma__PlatformIpAllowlistClient<$Result.GetResult<Prisma.$PlatformIpAllowlistPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one PlatformIpAllowlist that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {PlatformIpAllowlistFindUniqueOrThrowArgs} args - Arguments to find a PlatformIpAllowlist
     * @example
     * // Get one PlatformIpAllowlist
     * const platformIpAllowlist = await prisma.platformIpAllowlist.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends PlatformIpAllowlistFindUniqueOrThrowArgs>(args: SelectSubset<T, PlatformIpAllowlistFindUniqueOrThrowArgs<ExtArgs>>): Prisma__PlatformIpAllowlistClient<$Result.GetResult<Prisma.$PlatformIpAllowlistPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first PlatformIpAllowlist that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformIpAllowlistFindFirstArgs} args - Arguments to find a PlatformIpAllowlist
     * @example
     * // Get one PlatformIpAllowlist
     * const platformIpAllowlist = await prisma.platformIpAllowlist.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends PlatformIpAllowlistFindFirstArgs>(args?: SelectSubset<T, PlatformIpAllowlistFindFirstArgs<ExtArgs>>): Prisma__PlatformIpAllowlistClient<$Result.GetResult<Prisma.$PlatformIpAllowlistPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first PlatformIpAllowlist that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformIpAllowlistFindFirstOrThrowArgs} args - Arguments to find a PlatformIpAllowlist
     * @example
     * // Get one PlatformIpAllowlist
     * const platformIpAllowlist = await prisma.platformIpAllowlist.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends PlatformIpAllowlistFindFirstOrThrowArgs>(args?: SelectSubset<T, PlatformIpAllowlistFindFirstOrThrowArgs<ExtArgs>>): Prisma__PlatformIpAllowlistClient<$Result.GetResult<Prisma.$PlatformIpAllowlistPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more PlatformIpAllowlists that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformIpAllowlistFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all PlatformIpAllowlists
     * const platformIpAllowlists = await prisma.platformIpAllowlist.findMany()
     * 
     * // Get first 10 PlatformIpAllowlists
     * const platformIpAllowlists = await prisma.platformIpAllowlist.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const platformIpAllowlistWithIdOnly = await prisma.platformIpAllowlist.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends PlatformIpAllowlistFindManyArgs>(args?: SelectSubset<T, PlatformIpAllowlistFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PlatformIpAllowlistPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a PlatformIpAllowlist.
     * @param {PlatformIpAllowlistCreateArgs} args - Arguments to create a PlatformIpAllowlist.
     * @example
     * // Create one PlatformIpAllowlist
     * const PlatformIpAllowlist = await prisma.platformIpAllowlist.create({
     *   data: {
     *     // ... data to create a PlatformIpAllowlist
     *   }
     * })
     * 
     */
    create<T extends PlatformIpAllowlistCreateArgs>(args: SelectSubset<T, PlatformIpAllowlistCreateArgs<ExtArgs>>): Prisma__PlatformIpAllowlistClient<$Result.GetResult<Prisma.$PlatformIpAllowlistPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many PlatformIpAllowlists.
     * @param {PlatformIpAllowlistCreateManyArgs} args - Arguments to create many PlatformIpAllowlists.
     * @example
     * // Create many PlatformIpAllowlists
     * const platformIpAllowlist = await prisma.platformIpAllowlist.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends PlatformIpAllowlistCreateManyArgs>(args?: SelectSubset<T, PlatformIpAllowlistCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many PlatformIpAllowlists and returns the data saved in the database.
     * @param {PlatformIpAllowlistCreateManyAndReturnArgs} args - Arguments to create many PlatformIpAllowlists.
     * @example
     * // Create many PlatformIpAllowlists
     * const platformIpAllowlist = await prisma.platformIpAllowlist.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many PlatformIpAllowlists and only return the `id`
     * const platformIpAllowlistWithIdOnly = await prisma.platformIpAllowlist.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends PlatformIpAllowlistCreateManyAndReturnArgs>(args?: SelectSubset<T, PlatformIpAllowlistCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PlatformIpAllowlistPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a PlatformIpAllowlist.
     * @param {PlatformIpAllowlistDeleteArgs} args - Arguments to delete one PlatformIpAllowlist.
     * @example
     * // Delete one PlatformIpAllowlist
     * const PlatformIpAllowlist = await prisma.platformIpAllowlist.delete({
     *   where: {
     *     // ... filter to delete one PlatformIpAllowlist
     *   }
     * })
     * 
     */
    delete<T extends PlatformIpAllowlistDeleteArgs>(args: SelectSubset<T, PlatformIpAllowlistDeleteArgs<ExtArgs>>): Prisma__PlatformIpAllowlistClient<$Result.GetResult<Prisma.$PlatformIpAllowlistPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one PlatformIpAllowlist.
     * @param {PlatformIpAllowlistUpdateArgs} args - Arguments to update one PlatformIpAllowlist.
     * @example
     * // Update one PlatformIpAllowlist
     * const platformIpAllowlist = await prisma.platformIpAllowlist.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends PlatformIpAllowlistUpdateArgs>(args: SelectSubset<T, PlatformIpAllowlistUpdateArgs<ExtArgs>>): Prisma__PlatformIpAllowlistClient<$Result.GetResult<Prisma.$PlatformIpAllowlistPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more PlatformIpAllowlists.
     * @param {PlatformIpAllowlistDeleteManyArgs} args - Arguments to filter PlatformIpAllowlists to delete.
     * @example
     * // Delete a few PlatformIpAllowlists
     * const { count } = await prisma.platformIpAllowlist.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends PlatformIpAllowlistDeleteManyArgs>(args?: SelectSubset<T, PlatformIpAllowlistDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more PlatformIpAllowlists.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformIpAllowlistUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many PlatformIpAllowlists
     * const platformIpAllowlist = await prisma.platformIpAllowlist.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends PlatformIpAllowlistUpdateManyArgs>(args: SelectSubset<T, PlatformIpAllowlistUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more PlatformIpAllowlists and returns the data updated in the database.
     * @param {PlatformIpAllowlistUpdateManyAndReturnArgs} args - Arguments to update many PlatformIpAllowlists.
     * @example
     * // Update many PlatformIpAllowlists
     * const platformIpAllowlist = await prisma.platformIpAllowlist.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more PlatformIpAllowlists and only return the `id`
     * const platformIpAllowlistWithIdOnly = await prisma.platformIpAllowlist.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends PlatformIpAllowlistUpdateManyAndReturnArgs>(args: SelectSubset<T, PlatformIpAllowlistUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PlatformIpAllowlistPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one PlatformIpAllowlist.
     * @param {PlatformIpAllowlistUpsertArgs} args - Arguments to update or create a PlatformIpAllowlist.
     * @example
     * // Update or create a PlatformIpAllowlist
     * const platformIpAllowlist = await prisma.platformIpAllowlist.upsert({
     *   create: {
     *     // ... data to create a PlatformIpAllowlist
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the PlatformIpAllowlist we want to update
     *   }
     * })
     */
    upsert<T extends PlatformIpAllowlistUpsertArgs>(args: SelectSubset<T, PlatformIpAllowlistUpsertArgs<ExtArgs>>): Prisma__PlatformIpAllowlistClient<$Result.GetResult<Prisma.$PlatformIpAllowlistPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of PlatformIpAllowlists.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformIpAllowlistCountArgs} args - Arguments to filter PlatformIpAllowlists to count.
     * @example
     * // Count the number of PlatformIpAllowlists
     * const count = await prisma.platformIpAllowlist.count({
     *   where: {
     *     // ... the filter for the PlatformIpAllowlists we want to count
     *   }
     * })
    **/
    count<T extends PlatformIpAllowlistCountArgs>(
      args?: Subset<T, PlatformIpAllowlistCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], PlatformIpAllowlistCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a PlatformIpAllowlist.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformIpAllowlistAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends PlatformIpAllowlistAggregateArgs>(args: Subset<T, PlatformIpAllowlistAggregateArgs>): Prisma.PrismaPromise<GetPlatformIpAllowlistAggregateType<T>>

    /**
     * Group by PlatformIpAllowlist.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformIpAllowlistGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends PlatformIpAllowlistGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: PlatformIpAllowlistGroupByArgs['orderBy'] }
        : { orderBy?: PlatformIpAllowlistGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, PlatformIpAllowlistGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetPlatformIpAllowlistGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the PlatformIpAllowlist model
   */
  readonly fields: PlatformIpAllowlistFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for PlatformIpAllowlist.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__PlatformIpAllowlistClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    platformTenant<T extends PlatformTenantDefaultArgs<ExtArgs> = {}>(args?: Subset<T, PlatformTenantDefaultArgs<ExtArgs>>): Prisma__PlatformTenantClient<$Result.GetResult<Prisma.$PlatformTenantPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the PlatformIpAllowlist model
   */
  interface PlatformIpAllowlistFieldRefs {
    readonly id: FieldRef<"PlatformIpAllowlist", 'String'>
    readonly platformTenantId: FieldRef<"PlatformIpAllowlist", 'String'>
    readonly cidr: FieldRef<"PlatformIpAllowlist", 'String'>
    readonly label: FieldRef<"PlatformIpAllowlist", 'String'>
    readonly createdBy: FieldRef<"PlatformIpAllowlist", 'String'>
    readonly createdAt: FieldRef<"PlatformIpAllowlist", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * PlatformIpAllowlist findUnique
   */
  export type PlatformIpAllowlistFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformIpAllowlist
     */
    select?: PlatformIpAllowlistSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformIpAllowlist
     */
    omit?: PlatformIpAllowlistOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformIpAllowlistInclude<ExtArgs> | null
    /**
     * Filter, which PlatformIpAllowlist to fetch.
     */
    where: PlatformIpAllowlistWhereUniqueInput
  }

  /**
   * PlatformIpAllowlist findUniqueOrThrow
   */
  export type PlatformIpAllowlistFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformIpAllowlist
     */
    select?: PlatformIpAllowlistSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformIpAllowlist
     */
    omit?: PlatformIpAllowlistOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformIpAllowlistInclude<ExtArgs> | null
    /**
     * Filter, which PlatformIpAllowlist to fetch.
     */
    where: PlatformIpAllowlistWhereUniqueInput
  }

  /**
   * PlatformIpAllowlist findFirst
   */
  export type PlatformIpAllowlistFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformIpAllowlist
     */
    select?: PlatformIpAllowlistSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformIpAllowlist
     */
    omit?: PlatformIpAllowlistOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformIpAllowlistInclude<ExtArgs> | null
    /**
     * Filter, which PlatformIpAllowlist to fetch.
     */
    where?: PlatformIpAllowlistWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PlatformIpAllowlists to fetch.
     */
    orderBy?: PlatformIpAllowlistOrderByWithRelationInput | PlatformIpAllowlistOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for PlatformIpAllowlists.
     */
    cursor?: PlatformIpAllowlistWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PlatformIpAllowlists from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PlatformIpAllowlists.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of PlatformIpAllowlists.
     */
    distinct?: PlatformIpAllowlistScalarFieldEnum | PlatformIpAllowlistScalarFieldEnum[]
  }

  /**
   * PlatformIpAllowlist findFirstOrThrow
   */
  export type PlatformIpAllowlistFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformIpAllowlist
     */
    select?: PlatformIpAllowlistSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformIpAllowlist
     */
    omit?: PlatformIpAllowlistOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformIpAllowlistInclude<ExtArgs> | null
    /**
     * Filter, which PlatformIpAllowlist to fetch.
     */
    where?: PlatformIpAllowlistWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PlatformIpAllowlists to fetch.
     */
    orderBy?: PlatformIpAllowlistOrderByWithRelationInput | PlatformIpAllowlistOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for PlatformIpAllowlists.
     */
    cursor?: PlatformIpAllowlistWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PlatformIpAllowlists from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PlatformIpAllowlists.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of PlatformIpAllowlists.
     */
    distinct?: PlatformIpAllowlistScalarFieldEnum | PlatformIpAllowlistScalarFieldEnum[]
  }

  /**
   * PlatformIpAllowlist findMany
   */
  export type PlatformIpAllowlistFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformIpAllowlist
     */
    select?: PlatformIpAllowlistSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformIpAllowlist
     */
    omit?: PlatformIpAllowlistOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformIpAllowlistInclude<ExtArgs> | null
    /**
     * Filter, which PlatformIpAllowlists to fetch.
     */
    where?: PlatformIpAllowlistWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PlatformIpAllowlists to fetch.
     */
    orderBy?: PlatformIpAllowlistOrderByWithRelationInput | PlatformIpAllowlistOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing PlatformIpAllowlists.
     */
    cursor?: PlatformIpAllowlistWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PlatformIpAllowlists from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PlatformIpAllowlists.
     */
    skip?: number
    distinct?: PlatformIpAllowlistScalarFieldEnum | PlatformIpAllowlistScalarFieldEnum[]
  }

  /**
   * PlatformIpAllowlist create
   */
  export type PlatformIpAllowlistCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformIpAllowlist
     */
    select?: PlatformIpAllowlistSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformIpAllowlist
     */
    omit?: PlatformIpAllowlistOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformIpAllowlistInclude<ExtArgs> | null
    /**
     * The data needed to create a PlatformIpAllowlist.
     */
    data: XOR<PlatformIpAllowlistCreateInput, PlatformIpAllowlistUncheckedCreateInput>
  }

  /**
   * PlatformIpAllowlist createMany
   */
  export type PlatformIpAllowlistCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many PlatformIpAllowlists.
     */
    data: PlatformIpAllowlistCreateManyInput | PlatformIpAllowlistCreateManyInput[]
  }

  /**
   * PlatformIpAllowlist createManyAndReturn
   */
  export type PlatformIpAllowlistCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformIpAllowlist
     */
    select?: PlatformIpAllowlistSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformIpAllowlist
     */
    omit?: PlatformIpAllowlistOmit<ExtArgs> | null
    /**
     * The data used to create many PlatformIpAllowlists.
     */
    data: PlatformIpAllowlistCreateManyInput | PlatformIpAllowlistCreateManyInput[]
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformIpAllowlistIncludeCreateManyAndReturn<ExtArgs> | null
  }

  /**
   * PlatformIpAllowlist update
   */
  export type PlatformIpAllowlistUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformIpAllowlist
     */
    select?: PlatformIpAllowlistSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformIpAllowlist
     */
    omit?: PlatformIpAllowlistOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformIpAllowlistInclude<ExtArgs> | null
    /**
     * The data needed to update a PlatformIpAllowlist.
     */
    data: XOR<PlatformIpAllowlistUpdateInput, PlatformIpAllowlistUncheckedUpdateInput>
    /**
     * Choose, which PlatformIpAllowlist to update.
     */
    where: PlatformIpAllowlistWhereUniqueInput
  }

  /**
   * PlatformIpAllowlist updateMany
   */
  export type PlatformIpAllowlistUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update PlatformIpAllowlists.
     */
    data: XOR<PlatformIpAllowlistUpdateManyMutationInput, PlatformIpAllowlistUncheckedUpdateManyInput>
    /**
     * Filter which PlatformIpAllowlists to update
     */
    where?: PlatformIpAllowlistWhereInput
    /**
     * Limit how many PlatformIpAllowlists to update.
     */
    limit?: number
  }

  /**
   * PlatformIpAllowlist updateManyAndReturn
   */
  export type PlatformIpAllowlistUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformIpAllowlist
     */
    select?: PlatformIpAllowlistSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformIpAllowlist
     */
    omit?: PlatformIpAllowlistOmit<ExtArgs> | null
    /**
     * The data used to update PlatformIpAllowlists.
     */
    data: XOR<PlatformIpAllowlistUpdateManyMutationInput, PlatformIpAllowlistUncheckedUpdateManyInput>
    /**
     * Filter which PlatformIpAllowlists to update
     */
    where?: PlatformIpAllowlistWhereInput
    /**
     * Limit how many PlatformIpAllowlists to update.
     */
    limit?: number
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformIpAllowlistIncludeUpdateManyAndReturn<ExtArgs> | null
  }

  /**
   * PlatformIpAllowlist upsert
   */
  export type PlatformIpAllowlistUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformIpAllowlist
     */
    select?: PlatformIpAllowlistSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformIpAllowlist
     */
    omit?: PlatformIpAllowlistOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformIpAllowlistInclude<ExtArgs> | null
    /**
     * The filter to search for the PlatformIpAllowlist to update in case it exists.
     */
    where: PlatformIpAllowlistWhereUniqueInput
    /**
     * In case the PlatformIpAllowlist found by the `where` argument doesn't exist, create a new PlatformIpAllowlist with this data.
     */
    create: XOR<PlatformIpAllowlistCreateInput, PlatformIpAllowlistUncheckedCreateInput>
    /**
     * In case the PlatformIpAllowlist was found with the provided `where` argument, update it with this data.
     */
    update: XOR<PlatformIpAllowlistUpdateInput, PlatformIpAllowlistUncheckedUpdateInput>
  }

  /**
   * PlatformIpAllowlist delete
   */
  export type PlatformIpAllowlistDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformIpAllowlist
     */
    select?: PlatformIpAllowlistSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformIpAllowlist
     */
    omit?: PlatformIpAllowlistOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformIpAllowlistInclude<ExtArgs> | null
    /**
     * Filter which PlatformIpAllowlist to delete.
     */
    where: PlatformIpAllowlistWhereUniqueInput
  }

  /**
   * PlatformIpAllowlist deleteMany
   */
  export type PlatformIpAllowlistDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which PlatformIpAllowlists to delete
     */
    where?: PlatformIpAllowlistWhereInput
    /**
     * Limit how many PlatformIpAllowlists to delete.
     */
    limit?: number
  }

  /**
   * PlatformIpAllowlist without action
   */
  export type PlatformIpAllowlistDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformIpAllowlist
     */
    select?: PlatformIpAllowlistSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformIpAllowlist
     */
    omit?: PlatformIpAllowlistOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PlatformIpAllowlistInclude<ExtArgs> | null
  }


  /**
   * Model PlatformAuditLog
   */

  export type AggregatePlatformAuditLog = {
    _count: PlatformAuditLogCountAggregateOutputType | null
    _min: PlatformAuditLogMinAggregateOutputType | null
    _max: PlatformAuditLogMaxAggregateOutputType | null
  }

  export type PlatformAuditLogMinAggregateOutputType = {
    id: string | null
    action: string | null
    app: string | null
    performedBy: string | null
    performedByEmail: string | null
    targetTenantId: string | null
    targetTenantName: string | null
    metadata: string | null
    createdAt: Date | null
  }

  export type PlatformAuditLogMaxAggregateOutputType = {
    id: string | null
    action: string | null
    app: string | null
    performedBy: string | null
    performedByEmail: string | null
    targetTenantId: string | null
    targetTenantName: string | null
    metadata: string | null
    createdAt: Date | null
  }

  export type PlatformAuditLogCountAggregateOutputType = {
    id: number
    action: number
    app: number
    performedBy: number
    performedByEmail: number
    targetTenantId: number
    targetTenantName: number
    metadata: number
    createdAt: number
    _all: number
  }


  export type PlatformAuditLogMinAggregateInputType = {
    id?: true
    action?: true
    app?: true
    performedBy?: true
    performedByEmail?: true
    targetTenantId?: true
    targetTenantName?: true
    metadata?: true
    createdAt?: true
  }

  export type PlatformAuditLogMaxAggregateInputType = {
    id?: true
    action?: true
    app?: true
    performedBy?: true
    performedByEmail?: true
    targetTenantId?: true
    targetTenantName?: true
    metadata?: true
    createdAt?: true
  }

  export type PlatformAuditLogCountAggregateInputType = {
    id?: true
    action?: true
    app?: true
    performedBy?: true
    performedByEmail?: true
    targetTenantId?: true
    targetTenantName?: true
    metadata?: true
    createdAt?: true
    _all?: true
  }

  export type PlatformAuditLogAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which PlatformAuditLog to aggregate.
     */
    where?: PlatformAuditLogWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PlatformAuditLogs to fetch.
     */
    orderBy?: PlatformAuditLogOrderByWithRelationInput | PlatformAuditLogOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: PlatformAuditLogWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PlatformAuditLogs from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PlatformAuditLogs.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned PlatformAuditLogs
    **/
    _count?: true | PlatformAuditLogCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: PlatformAuditLogMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: PlatformAuditLogMaxAggregateInputType
  }

  export type GetPlatformAuditLogAggregateType<T extends PlatformAuditLogAggregateArgs> = {
        [P in keyof T & keyof AggregatePlatformAuditLog]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregatePlatformAuditLog[P]>
      : GetScalarType<T[P], AggregatePlatformAuditLog[P]>
  }




  export type PlatformAuditLogGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: PlatformAuditLogWhereInput
    orderBy?: PlatformAuditLogOrderByWithAggregationInput | PlatformAuditLogOrderByWithAggregationInput[]
    by: PlatformAuditLogScalarFieldEnum[] | PlatformAuditLogScalarFieldEnum
    having?: PlatformAuditLogScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: PlatformAuditLogCountAggregateInputType | true
    _min?: PlatformAuditLogMinAggregateInputType
    _max?: PlatformAuditLogMaxAggregateInputType
  }

  export type PlatformAuditLogGroupByOutputType = {
    id: string
    action: string
    app: string
    performedBy: string
    performedByEmail: string | null
    targetTenantId: string | null
    targetTenantName: string | null
    metadata: string | null
    createdAt: Date
    _count: PlatformAuditLogCountAggregateOutputType | null
    _min: PlatformAuditLogMinAggregateOutputType | null
    _max: PlatformAuditLogMaxAggregateOutputType | null
  }

  type GetPlatformAuditLogGroupByPayload<T extends PlatformAuditLogGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<PlatformAuditLogGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof PlatformAuditLogGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], PlatformAuditLogGroupByOutputType[P]>
            : GetScalarType<T[P], PlatformAuditLogGroupByOutputType[P]>
        }
      >
    >


  export type PlatformAuditLogSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    action?: boolean
    app?: boolean
    performedBy?: boolean
    performedByEmail?: boolean
    targetTenantId?: boolean
    targetTenantName?: boolean
    metadata?: boolean
    createdAt?: boolean
  }, ExtArgs["result"]["platformAuditLog"]>

  export type PlatformAuditLogSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    action?: boolean
    app?: boolean
    performedBy?: boolean
    performedByEmail?: boolean
    targetTenantId?: boolean
    targetTenantName?: boolean
    metadata?: boolean
    createdAt?: boolean
  }, ExtArgs["result"]["platformAuditLog"]>

  export type PlatformAuditLogSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    action?: boolean
    app?: boolean
    performedBy?: boolean
    performedByEmail?: boolean
    targetTenantId?: boolean
    targetTenantName?: boolean
    metadata?: boolean
    createdAt?: boolean
  }, ExtArgs["result"]["platformAuditLog"]>

  export type PlatformAuditLogSelectScalar = {
    id?: boolean
    action?: boolean
    app?: boolean
    performedBy?: boolean
    performedByEmail?: boolean
    targetTenantId?: boolean
    targetTenantName?: boolean
    metadata?: boolean
    createdAt?: boolean
  }

  export type PlatformAuditLogOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "action" | "app" | "performedBy" | "performedByEmail" | "targetTenantId" | "targetTenantName" | "metadata" | "createdAt", ExtArgs["result"]["platformAuditLog"]>

  export type $PlatformAuditLogPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "PlatformAuditLog"
    objects: {}
    scalars: $Extensions.GetPayloadResult<{
      id: string
      action: string
      app: string
      performedBy: string
      performedByEmail: string | null
      targetTenantId: string | null
      targetTenantName: string | null
      metadata: string | null
      createdAt: Date
    }, ExtArgs["result"]["platformAuditLog"]>
    composites: {}
  }

  type PlatformAuditLogGetPayload<S extends boolean | null | undefined | PlatformAuditLogDefaultArgs> = $Result.GetResult<Prisma.$PlatformAuditLogPayload, S>

  type PlatformAuditLogCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<PlatformAuditLogFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: PlatformAuditLogCountAggregateInputType | true
    }

  export interface PlatformAuditLogDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['PlatformAuditLog'], meta: { name: 'PlatformAuditLog' } }
    /**
     * Find zero or one PlatformAuditLog that matches the filter.
     * @param {PlatformAuditLogFindUniqueArgs} args - Arguments to find a PlatformAuditLog
     * @example
     * // Get one PlatformAuditLog
     * const platformAuditLog = await prisma.platformAuditLog.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends PlatformAuditLogFindUniqueArgs>(args: SelectSubset<T, PlatformAuditLogFindUniqueArgs<ExtArgs>>): Prisma__PlatformAuditLogClient<$Result.GetResult<Prisma.$PlatformAuditLogPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one PlatformAuditLog that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {PlatformAuditLogFindUniqueOrThrowArgs} args - Arguments to find a PlatformAuditLog
     * @example
     * // Get one PlatformAuditLog
     * const platformAuditLog = await prisma.platformAuditLog.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends PlatformAuditLogFindUniqueOrThrowArgs>(args: SelectSubset<T, PlatformAuditLogFindUniqueOrThrowArgs<ExtArgs>>): Prisma__PlatformAuditLogClient<$Result.GetResult<Prisma.$PlatformAuditLogPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first PlatformAuditLog that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformAuditLogFindFirstArgs} args - Arguments to find a PlatformAuditLog
     * @example
     * // Get one PlatformAuditLog
     * const platformAuditLog = await prisma.platformAuditLog.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends PlatformAuditLogFindFirstArgs>(args?: SelectSubset<T, PlatformAuditLogFindFirstArgs<ExtArgs>>): Prisma__PlatformAuditLogClient<$Result.GetResult<Prisma.$PlatformAuditLogPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first PlatformAuditLog that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformAuditLogFindFirstOrThrowArgs} args - Arguments to find a PlatformAuditLog
     * @example
     * // Get one PlatformAuditLog
     * const platformAuditLog = await prisma.platformAuditLog.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends PlatformAuditLogFindFirstOrThrowArgs>(args?: SelectSubset<T, PlatformAuditLogFindFirstOrThrowArgs<ExtArgs>>): Prisma__PlatformAuditLogClient<$Result.GetResult<Prisma.$PlatformAuditLogPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more PlatformAuditLogs that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformAuditLogFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all PlatformAuditLogs
     * const platformAuditLogs = await prisma.platformAuditLog.findMany()
     * 
     * // Get first 10 PlatformAuditLogs
     * const platformAuditLogs = await prisma.platformAuditLog.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const platformAuditLogWithIdOnly = await prisma.platformAuditLog.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends PlatformAuditLogFindManyArgs>(args?: SelectSubset<T, PlatformAuditLogFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PlatformAuditLogPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a PlatformAuditLog.
     * @param {PlatformAuditLogCreateArgs} args - Arguments to create a PlatformAuditLog.
     * @example
     * // Create one PlatformAuditLog
     * const PlatformAuditLog = await prisma.platformAuditLog.create({
     *   data: {
     *     // ... data to create a PlatformAuditLog
     *   }
     * })
     * 
     */
    create<T extends PlatformAuditLogCreateArgs>(args: SelectSubset<T, PlatformAuditLogCreateArgs<ExtArgs>>): Prisma__PlatformAuditLogClient<$Result.GetResult<Prisma.$PlatformAuditLogPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many PlatformAuditLogs.
     * @param {PlatformAuditLogCreateManyArgs} args - Arguments to create many PlatformAuditLogs.
     * @example
     * // Create many PlatformAuditLogs
     * const platformAuditLog = await prisma.platformAuditLog.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends PlatformAuditLogCreateManyArgs>(args?: SelectSubset<T, PlatformAuditLogCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many PlatformAuditLogs and returns the data saved in the database.
     * @param {PlatformAuditLogCreateManyAndReturnArgs} args - Arguments to create many PlatformAuditLogs.
     * @example
     * // Create many PlatformAuditLogs
     * const platformAuditLog = await prisma.platformAuditLog.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many PlatformAuditLogs and only return the `id`
     * const platformAuditLogWithIdOnly = await prisma.platformAuditLog.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends PlatformAuditLogCreateManyAndReturnArgs>(args?: SelectSubset<T, PlatformAuditLogCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PlatformAuditLogPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a PlatformAuditLog.
     * @param {PlatformAuditLogDeleteArgs} args - Arguments to delete one PlatformAuditLog.
     * @example
     * // Delete one PlatformAuditLog
     * const PlatformAuditLog = await prisma.platformAuditLog.delete({
     *   where: {
     *     // ... filter to delete one PlatformAuditLog
     *   }
     * })
     * 
     */
    delete<T extends PlatformAuditLogDeleteArgs>(args: SelectSubset<T, PlatformAuditLogDeleteArgs<ExtArgs>>): Prisma__PlatformAuditLogClient<$Result.GetResult<Prisma.$PlatformAuditLogPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one PlatformAuditLog.
     * @param {PlatformAuditLogUpdateArgs} args - Arguments to update one PlatformAuditLog.
     * @example
     * // Update one PlatformAuditLog
     * const platformAuditLog = await prisma.platformAuditLog.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends PlatformAuditLogUpdateArgs>(args: SelectSubset<T, PlatformAuditLogUpdateArgs<ExtArgs>>): Prisma__PlatformAuditLogClient<$Result.GetResult<Prisma.$PlatformAuditLogPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more PlatformAuditLogs.
     * @param {PlatformAuditLogDeleteManyArgs} args - Arguments to filter PlatformAuditLogs to delete.
     * @example
     * // Delete a few PlatformAuditLogs
     * const { count } = await prisma.platformAuditLog.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends PlatformAuditLogDeleteManyArgs>(args?: SelectSubset<T, PlatformAuditLogDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more PlatformAuditLogs.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformAuditLogUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many PlatformAuditLogs
     * const platformAuditLog = await prisma.platformAuditLog.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends PlatformAuditLogUpdateManyArgs>(args: SelectSubset<T, PlatformAuditLogUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more PlatformAuditLogs and returns the data updated in the database.
     * @param {PlatformAuditLogUpdateManyAndReturnArgs} args - Arguments to update many PlatformAuditLogs.
     * @example
     * // Update many PlatformAuditLogs
     * const platformAuditLog = await prisma.platformAuditLog.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more PlatformAuditLogs and only return the `id`
     * const platformAuditLogWithIdOnly = await prisma.platformAuditLog.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends PlatformAuditLogUpdateManyAndReturnArgs>(args: SelectSubset<T, PlatformAuditLogUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PlatformAuditLogPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one PlatformAuditLog.
     * @param {PlatformAuditLogUpsertArgs} args - Arguments to update or create a PlatformAuditLog.
     * @example
     * // Update or create a PlatformAuditLog
     * const platformAuditLog = await prisma.platformAuditLog.upsert({
     *   create: {
     *     // ... data to create a PlatformAuditLog
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the PlatformAuditLog we want to update
     *   }
     * })
     */
    upsert<T extends PlatformAuditLogUpsertArgs>(args: SelectSubset<T, PlatformAuditLogUpsertArgs<ExtArgs>>): Prisma__PlatformAuditLogClient<$Result.GetResult<Prisma.$PlatformAuditLogPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of PlatformAuditLogs.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformAuditLogCountArgs} args - Arguments to filter PlatformAuditLogs to count.
     * @example
     * // Count the number of PlatformAuditLogs
     * const count = await prisma.platformAuditLog.count({
     *   where: {
     *     // ... the filter for the PlatformAuditLogs we want to count
     *   }
     * })
    **/
    count<T extends PlatformAuditLogCountArgs>(
      args?: Subset<T, PlatformAuditLogCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], PlatformAuditLogCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a PlatformAuditLog.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformAuditLogAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends PlatformAuditLogAggregateArgs>(args: Subset<T, PlatformAuditLogAggregateArgs>): Prisma.PrismaPromise<GetPlatformAuditLogAggregateType<T>>

    /**
     * Group by PlatformAuditLog.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PlatformAuditLogGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends PlatformAuditLogGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: PlatformAuditLogGroupByArgs['orderBy'] }
        : { orderBy?: PlatformAuditLogGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, PlatformAuditLogGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetPlatformAuditLogGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the PlatformAuditLog model
   */
  readonly fields: PlatformAuditLogFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for PlatformAuditLog.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__PlatformAuditLogClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the PlatformAuditLog model
   */
  interface PlatformAuditLogFieldRefs {
    readonly id: FieldRef<"PlatformAuditLog", 'String'>
    readonly action: FieldRef<"PlatformAuditLog", 'String'>
    readonly app: FieldRef<"PlatformAuditLog", 'String'>
    readonly performedBy: FieldRef<"PlatformAuditLog", 'String'>
    readonly performedByEmail: FieldRef<"PlatformAuditLog", 'String'>
    readonly targetTenantId: FieldRef<"PlatformAuditLog", 'String'>
    readonly targetTenantName: FieldRef<"PlatformAuditLog", 'String'>
    readonly metadata: FieldRef<"PlatformAuditLog", 'String'>
    readonly createdAt: FieldRef<"PlatformAuditLog", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * PlatformAuditLog findUnique
   */
  export type PlatformAuditLogFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformAuditLog
     */
    select?: PlatformAuditLogSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformAuditLog
     */
    omit?: PlatformAuditLogOmit<ExtArgs> | null
    /**
     * Filter, which PlatformAuditLog to fetch.
     */
    where: PlatformAuditLogWhereUniqueInput
  }

  /**
   * PlatformAuditLog findUniqueOrThrow
   */
  export type PlatformAuditLogFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformAuditLog
     */
    select?: PlatformAuditLogSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformAuditLog
     */
    omit?: PlatformAuditLogOmit<ExtArgs> | null
    /**
     * Filter, which PlatformAuditLog to fetch.
     */
    where: PlatformAuditLogWhereUniqueInput
  }

  /**
   * PlatformAuditLog findFirst
   */
  export type PlatformAuditLogFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformAuditLog
     */
    select?: PlatformAuditLogSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformAuditLog
     */
    omit?: PlatformAuditLogOmit<ExtArgs> | null
    /**
     * Filter, which PlatformAuditLog to fetch.
     */
    where?: PlatformAuditLogWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PlatformAuditLogs to fetch.
     */
    orderBy?: PlatformAuditLogOrderByWithRelationInput | PlatformAuditLogOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for PlatformAuditLogs.
     */
    cursor?: PlatformAuditLogWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PlatformAuditLogs from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PlatformAuditLogs.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of PlatformAuditLogs.
     */
    distinct?: PlatformAuditLogScalarFieldEnum | PlatformAuditLogScalarFieldEnum[]
  }

  /**
   * PlatformAuditLog findFirstOrThrow
   */
  export type PlatformAuditLogFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformAuditLog
     */
    select?: PlatformAuditLogSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformAuditLog
     */
    omit?: PlatformAuditLogOmit<ExtArgs> | null
    /**
     * Filter, which PlatformAuditLog to fetch.
     */
    where?: PlatformAuditLogWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PlatformAuditLogs to fetch.
     */
    orderBy?: PlatformAuditLogOrderByWithRelationInput | PlatformAuditLogOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for PlatformAuditLogs.
     */
    cursor?: PlatformAuditLogWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PlatformAuditLogs from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PlatformAuditLogs.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of PlatformAuditLogs.
     */
    distinct?: PlatformAuditLogScalarFieldEnum | PlatformAuditLogScalarFieldEnum[]
  }

  /**
   * PlatformAuditLog findMany
   */
  export type PlatformAuditLogFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformAuditLog
     */
    select?: PlatformAuditLogSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformAuditLog
     */
    omit?: PlatformAuditLogOmit<ExtArgs> | null
    /**
     * Filter, which PlatformAuditLogs to fetch.
     */
    where?: PlatformAuditLogWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PlatformAuditLogs to fetch.
     */
    orderBy?: PlatformAuditLogOrderByWithRelationInput | PlatformAuditLogOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing PlatformAuditLogs.
     */
    cursor?: PlatformAuditLogWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PlatformAuditLogs from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PlatformAuditLogs.
     */
    skip?: number
    distinct?: PlatformAuditLogScalarFieldEnum | PlatformAuditLogScalarFieldEnum[]
  }

  /**
   * PlatformAuditLog create
   */
  export type PlatformAuditLogCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformAuditLog
     */
    select?: PlatformAuditLogSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformAuditLog
     */
    omit?: PlatformAuditLogOmit<ExtArgs> | null
    /**
     * The data needed to create a PlatformAuditLog.
     */
    data: XOR<PlatformAuditLogCreateInput, PlatformAuditLogUncheckedCreateInput>
  }

  /**
   * PlatformAuditLog createMany
   */
  export type PlatformAuditLogCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many PlatformAuditLogs.
     */
    data: PlatformAuditLogCreateManyInput | PlatformAuditLogCreateManyInput[]
  }

  /**
   * PlatformAuditLog createManyAndReturn
   */
  export type PlatformAuditLogCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformAuditLog
     */
    select?: PlatformAuditLogSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformAuditLog
     */
    omit?: PlatformAuditLogOmit<ExtArgs> | null
    /**
     * The data used to create many PlatformAuditLogs.
     */
    data: PlatformAuditLogCreateManyInput | PlatformAuditLogCreateManyInput[]
  }

  /**
   * PlatformAuditLog update
   */
  export type PlatformAuditLogUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformAuditLog
     */
    select?: PlatformAuditLogSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformAuditLog
     */
    omit?: PlatformAuditLogOmit<ExtArgs> | null
    /**
     * The data needed to update a PlatformAuditLog.
     */
    data: XOR<PlatformAuditLogUpdateInput, PlatformAuditLogUncheckedUpdateInput>
    /**
     * Choose, which PlatformAuditLog to update.
     */
    where: PlatformAuditLogWhereUniqueInput
  }

  /**
   * PlatformAuditLog updateMany
   */
  export type PlatformAuditLogUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update PlatformAuditLogs.
     */
    data: XOR<PlatformAuditLogUpdateManyMutationInput, PlatformAuditLogUncheckedUpdateManyInput>
    /**
     * Filter which PlatformAuditLogs to update
     */
    where?: PlatformAuditLogWhereInput
    /**
     * Limit how many PlatformAuditLogs to update.
     */
    limit?: number
  }

  /**
   * PlatformAuditLog updateManyAndReturn
   */
  export type PlatformAuditLogUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformAuditLog
     */
    select?: PlatformAuditLogSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformAuditLog
     */
    omit?: PlatformAuditLogOmit<ExtArgs> | null
    /**
     * The data used to update PlatformAuditLogs.
     */
    data: XOR<PlatformAuditLogUpdateManyMutationInput, PlatformAuditLogUncheckedUpdateManyInput>
    /**
     * Filter which PlatformAuditLogs to update
     */
    where?: PlatformAuditLogWhereInput
    /**
     * Limit how many PlatformAuditLogs to update.
     */
    limit?: number
  }

  /**
   * PlatformAuditLog upsert
   */
  export type PlatformAuditLogUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformAuditLog
     */
    select?: PlatformAuditLogSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformAuditLog
     */
    omit?: PlatformAuditLogOmit<ExtArgs> | null
    /**
     * The filter to search for the PlatformAuditLog to update in case it exists.
     */
    where: PlatformAuditLogWhereUniqueInput
    /**
     * In case the PlatformAuditLog found by the `where` argument doesn't exist, create a new PlatformAuditLog with this data.
     */
    create: XOR<PlatformAuditLogCreateInput, PlatformAuditLogUncheckedCreateInput>
    /**
     * In case the PlatformAuditLog was found with the provided `where` argument, update it with this data.
     */
    update: XOR<PlatformAuditLogUpdateInput, PlatformAuditLogUncheckedUpdateInput>
  }

  /**
   * PlatformAuditLog delete
   */
  export type PlatformAuditLogDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformAuditLog
     */
    select?: PlatformAuditLogSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformAuditLog
     */
    omit?: PlatformAuditLogOmit<ExtArgs> | null
    /**
     * Filter which PlatformAuditLog to delete.
     */
    where: PlatformAuditLogWhereUniqueInput
  }

  /**
   * PlatformAuditLog deleteMany
   */
  export type PlatformAuditLogDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which PlatformAuditLogs to delete
     */
    where?: PlatformAuditLogWhereInput
    /**
     * Limit how many PlatformAuditLogs to delete.
     */
    limit?: number
  }

  /**
   * PlatformAuditLog without action
   */
  export type PlatformAuditLogDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PlatformAuditLog
     */
    select?: PlatformAuditLogSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PlatformAuditLog
     */
    omit?: PlatformAuditLogOmit<ExtArgs> | null
  }


  /**
   * Model VendorLicense
   */

  export type AggregateVendorLicense = {
    _count: VendorLicenseCountAggregateOutputType | null
    _avg: VendorLicenseAvgAggregateOutputType | null
    _sum: VendorLicenseSumAggregateOutputType | null
    _min: VendorLicenseMinAggregateOutputType | null
    _max: VendorLicenseMaxAggregateOutputType | null
  }

  export type VendorLicenseAvgAggregateOutputType = {
    maxInstalls: number | null
  }

  export type VendorLicenseSumAggregateOutputType = {
    maxInstalls: number | null
  }

  export type VendorLicenseMinAggregateOutputType = {
    id: string | null
    keyHash: string | null
    keyPrefix: string | null
    label: string | null
    clientName: string | null
    clientEmail: string | null
    status: string | null
    maxInstalls: number | null
    notes: string | null
    createdAt: Date | null
    revokedAt: Date | null
  }

  export type VendorLicenseMaxAggregateOutputType = {
    id: string | null
    keyHash: string | null
    keyPrefix: string | null
    label: string | null
    clientName: string | null
    clientEmail: string | null
    status: string | null
    maxInstalls: number | null
    notes: string | null
    createdAt: Date | null
    revokedAt: Date | null
  }

  export type VendorLicenseCountAggregateOutputType = {
    id: number
    keyHash: number
    keyPrefix: number
    label: number
    clientName: number
    clientEmail: number
    status: number
    maxInstalls: number
    notes: number
    createdAt: number
    revokedAt: number
    _all: number
  }


  export type VendorLicenseAvgAggregateInputType = {
    maxInstalls?: true
  }

  export type VendorLicenseSumAggregateInputType = {
    maxInstalls?: true
  }

  export type VendorLicenseMinAggregateInputType = {
    id?: true
    keyHash?: true
    keyPrefix?: true
    label?: true
    clientName?: true
    clientEmail?: true
    status?: true
    maxInstalls?: true
    notes?: true
    createdAt?: true
    revokedAt?: true
  }

  export type VendorLicenseMaxAggregateInputType = {
    id?: true
    keyHash?: true
    keyPrefix?: true
    label?: true
    clientName?: true
    clientEmail?: true
    status?: true
    maxInstalls?: true
    notes?: true
    createdAt?: true
    revokedAt?: true
  }

  export type VendorLicenseCountAggregateInputType = {
    id?: true
    keyHash?: true
    keyPrefix?: true
    label?: true
    clientName?: true
    clientEmail?: true
    status?: true
    maxInstalls?: true
    notes?: true
    createdAt?: true
    revokedAt?: true
    _all?: true
  }

  export type VendorLicenseAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which VendorLicense to aggregate.
     */
    where?: VendorLicenseWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of VendorLicenses to fetch.
     */
    orderBy?: VendorLicenseOrderByWithRelationInput | VendorLicenseOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: VendorLicenseWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` VendorLicenses from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` VendorLicenses.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned VendorLicenses
    **/
    _count?: true | VendorLicenseCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to average
    **/
    _avg?: VendorLicenseAvgAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to sum
    **/
    _sum?: VendorLicenseSumAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: VendorLicenseMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: VendorLicenseMaxAggregateInputType
  }

  export type GetVendorLicenseAggregateType<T extends VendorLicenseAggregateArgs> = {
        [P in keyof T & keyof AggregateVendorLicense]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateVendorLicense[P]>
      : GetScalarType<T[P], AggregateVendorLicense[P]>
  }




  export type VendorLicenseGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: VendorLicenseWhereInput
    orderBy?: VendorLicenseOrderByWithAggregationInput | VendorLicenseOrderByWithAggregationInput[]
    by: VendorLicenseScalarFieldEnum[] | VendorLicenseScalarFieldEnum
    having?: VendorLicenseScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: VendorLicenseCountAggregateInputType | true
    _avg?: VendorLicenseAvgAggregateInputType
    _sum?: VendorLicenseSumAggregateInputType
    _min?: VendorLicenseMinAggregateInputType
    _max?: VendorLicenseMaxAggregateInputType
  }

  export type VendorLicenseGroupByOutputType = {
    id: string
    keyHash: string
    keyPrefix: string
    label: string
    clientName: string | null
    clientEmail: string | null
    status: string
    maxInstalls: number
    notes: string | null
    createdAt: Date
    revokedAt: Date | null
    _count: VendorLicenseCountAggregateOutputType | null
    _avg: VendorLicenseAvgAggregateOutputType | null
    _sum: VendorLicenseSumAggregateOutputType | null
    _min: VendorLicenseMinAggregateOutputType | null
    _max: VendorLicenseMaxAggregateOutputType | null
  }

  type GetVendorLicenseGroupByPayload<T extends VendorLicenseGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<VendorLicenseGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof VendorLicenseGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], VendorLicenseGroupByOutputType[P]>
            : GetScalarType<T[P], VendorLicenseGroupByOutputType[P]>
        }
      >
    >


  export type VendorLicenseSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    keyHash?: boolean
    keyPrefix?: boolean
    label?: boolean
    clientName?: boolean
    clientEmail?: boolean
    status?: boolean
    maxInstalls?: boolean
    notes?: boolean
    createdAt?: boolean
    revokedAt?: boolean
    installs?: boolean | VendorLicense$installsArgs<ExtArgs>
    _count?: boolean | VendorLicenseCountOutputTypeDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["vendorLicense"]>

  export type VendorLicenseSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    keyHash?: boolean
    keyPrefix?: boolean
    label?: boolean
    clientName?: boolean
    clientEmail?: boolean
    status?: boolean
    maxInstalls?: boolean
    notes?: boolean
    createdAt?: boolean
    revokedAt?: boolean
  }, ExtArgs["result"]["vendorLicense"]>

  export type VendorLicenseSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    keyHash?: boolean
    keyPrefix?: boolean
    label?: boolean
    clientName?: boolean
    clientEmail?: boolean
    status?: boolean
    maxInstalls?: boolean
    notes?: boolean
    createdAt?: boolean
    revokedAt?: boolean
  }, ExtArgs["result"]["vendorLicense"]>

  export type VendorLicenseSelectScalar = {
    id?: boolean
    keyHash?: boolean
    keyPrefix?: boolean
    label?: boolean
    clientName?: boolean
    clientEmail?: boolean
    status?: boolean
    maxInstalls?: boolean
    notes?: boolean
    createdAt?: boolean
    revokedAt?: boolean
  }

  export type VendorLicenseOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "keyHash" | "keyPrefix" | "label" | "clientName" | "clientEmail" | "status" | "maxInstalls" | "notes" | "createdAt" | "revokedAt", ExtArgs["result"]["vendorLicense"]>
  export type VendorLicenseInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    installs?: boolean | VendorLicense$installsArgs<ExtArgs>
    _count?: boolean | VendorLicenseCountOutputTypeDefaultArgs<ExtArgs>
  }
  export type VendorLicenseIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {}
  export type VendorLicenseIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {}

  export type $VendorLicensePayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "VendorLicense"
    objects: {
      installs: Prisma.$VendorInstallPayload<ExtArgs>[]
    }
    scalars: $Extensions.GetPayloadResult<{
      id: string
      keyHash: string
      keyPrefix: string
      label: string
      clientName: string | null
      clientEmail: string | null
      status: string
      maxInstalls: number
      notes: string | null
      createdAt: Date
      revokedAt: Date | null
    }, ExtArgs["result"]["vendorLicense"]>
    composites: {}
  }

  type VendorLicenseGetPayload<S extends boolean | null | undefined | VendorLicenseDefaultArgs> = $Result.GetResult<Prisma.$VendorLicensePayload, S>

  type VendorLicenseCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<VendorLicenseFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: VendorLicenseCountAggregateInputType | true
    }

  export interface VendorLicenseDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['VendorLicense'], meta: { name: 'VendorLicense' } }
    /**
     * Find zero or one VendorLicense that matches the filter.
     * @param {VendorLicenseFindUniqueArgs} args - Arguments to find a VendorLicense
     * @example
     * // Get one VendorLicense
     * const vendorLicense = await prisma.vendorLicense.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends VendorLicenseFindUniqueArgs>(args: SelectSubset<T, VendorLicenseFindUniqueArgs<ExtArgs>>): Prisma__VendorLicenseClient<$Result.GetResult<Prisma.$VendorLicensePayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one VendorLicense that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {VendorLicenseFindUniqueOrThrowArgs} args - Arguments to find a VendorLicense
     * @example
     * // Get one VendorLicense
     * const vendorLicense = await prisma.vendorLicense.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends VendorLicenseFindUniqueOrThrowArgs>(args: SelectSubset<T, VendorLicenseFindUniqueOrThrowArgs<ExtArgs>>): Prisma__VendorLicenseClient<$Result.GetResult<Prisma.$VendorLicensePayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first VendorLicense that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {VendorLicenseFindFirstArgs} args - Arguments to find a VendorLicense
     * @example
     * // Get one VendorLicense
     * const vendorLicense = await prisma.vendorLicense.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends VendorLicenseFindFirstArgs>(args?: SelectSubset<T, VendorLicenseFindFirstArgs<ExtArgs>>): Prisma__VendorLicenseClient<$Result.GetResult<Prisma.$VendorLicensePayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first VendorLicense that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {VendorLicenseFindFirstOrThrowArgs} args - Arguments to find a VendorLicense
     * @example
     * // Get one VendorLicense
     * const vendorLicense = await prisma.vendorLicense.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends VendorLicenseFindFirstOrThrowArgs>(args?: SelectSubset<T, VendorLicenseFindFirstOrThrowArgs<ExtArgs>>): Prisma__VendorLicenseClient<$Result.GetResult<Prisma.$VendorLicensePayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more VendorLicenses that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {VendorLicenseFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all VendorLicenses
     * const vendorLicenses = await prisma.vendorLicense.findMany()
     * 
     * // Get first 10 VendorLicenses
     * const vendorLicenses = await prisma.vendorLicense.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const vendorLicenseWithIdOnly = await prisma.vendorLicense.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends VendorLicenseFindManyArgs>(args?: SelectSubset<T, VendorLicenseFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$VendorLicensePayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a VendorLicense.
     * @param {VendorLicenseCreateArgs} args - Arguments to create a VendorLicense.
     * @example
     * // Create one VendorLicense
     * const VendorLicense = await prisma.vendorLicense.create({
     *   data: {
     *     // ... data to create a VendorLicense
     *   }
     * })
     * 
     */
    create<T extends VendorLicenseCreateArgs>(args: SelectSubset<T, VendorLicenseCreateArgs<ExtArgs>>): Prisma__VendorLicenseClient<$Result.GetResult<Prisma.$VendorLicensePayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many VendorLicenses.
     * @param {VendorLicenseCreateManyArgs} args - Arguments to create many VendorLicenses.
     * @example
     * // Create many VendorLicenses
     * const vendorLicense = await prisma.vendorLicense.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends VendorLicenseCreateManyArgs>(args?: SelectSubset<T, VendorLicenseCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many VendorLicenses and returns the data saved in the database.
     * @param {VendorLicenseCreateManyAndReturnArgs} args - Arguments to create many VendorLicenses.
     * @example
     * // Create many VendorLicenses
     * const vendorLicense = await prisma.vendorLicense.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many VendorLicenses and only return the `id`
     * const vendorLicenseWithIdOnly = await prisma.vendorLicense.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends VendorLicenseCreateManyAndReturnArgs>(args?: SelectSubset<T, VendorLicenseCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$VendorLicensePayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a VendorLicense.
     * @param {VendorLicenseDeleteArgs} args - Arguments to delete one VendorLicense.
     * @example
     * // Delete one VendorLicense
     * const VendorLicense = await prisma.vendorLicense.delete({
     *   where: {
     *     // ... filter to delete one VendorLicense
     *   }
     * })
     * 
     */
    delete<T extends VendorLicenseDeleteArgs>(args: SelectSubset<T, VendorLicenseDeleteArgs<ExtArgs>>): Prisma__VendorLicenseClient<$Result.GetResult<Prisma.$VendorLicensePayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one VendorLicense.
     * @param {VendorLicenseUpdateArgs} args - Arguments to update one VendorLicense.
     * @example
     * // Update one VendorLicense
     * const vendorLicense = await prisma.vendorLicense.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends VendorLicenseUpdateArgs>(args: SelectSubset<T, VendorLicenseUpdateArgs<ExtArgs>>): Prisma__VendorLicenseClient<$Result.GetResult<Prisma.$VendorLicensePayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more VendorLicenses.
     * @param {VendorLicenseDeleteManyArgs} args - Arguments to filter VendorLicenses to delete.
     * @example
     * // Delete a few VendorLicenses
     * const { count } = await prisma.vendorLicense.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends VendorLicenseDeleteManyArgs>(args?: SelectSubset<T, VendorLicenseDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more VendorLicenses.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {VendorLicenseUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many VendorLicenses
     * const vendorLicense = await prisma.vendorLicense.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends VendorLicenseUpdateManyArgs>(args: SelectSubset<T, VendorLicenseUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more VendorLicenses and returns the data updated in the database.
     * @param {VendorLicenseUpdateManyAndReturnArgs} args - Arguments to update many VendorLicenses.
     * @example
     * // Update many VendorLicenses
     * const vendorLicense = await prisma.vendorLicense.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more VendorLicenses and only return the `id`
     * const vendorLicenseWithIdOnly = await prisma.vendorLicense.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends VendorLicenseUpdateManyAndReturnArgs>(args: SelectSubset<T, VendorLicenseUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$VendorLicensePayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one VendorLicense.
     * @param {VendorLicenseUpsertArgs} args - Arguments to update or create a VendorLicense.
     * @example
     * // Update or create a VendorLicense
     * const vendorLicense = await prisma.vendorLicense.upsert({
     *   create: {
     *     // ... data to create a VendorLicense
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the VendorLicense we want to update
     *   }
     * })
     */
    upsert<T extends VendorLicenseUpsertArgs>(args: SelectSubset<T, VendorLicenseUpsertArgs<ExtArgs>>): Prisma__VendorLicenseClient<$Result.GetResult<Prisma.$VendorLicensePayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of VendorLicenses.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {VendorLicenseCountArgs} args - Arguments to filter VendorLicenses to count.
     * @example
     * // Count the number of VendorLicenses
     * const count = await prisma.vendorLicense.count({
     *   where: {
     *     // ... the filter for the VendorLicenses we want to count
     *   }
     * })
    **/
    count<T extends VendorLicenseCountArgs>(
      args?: Subset<T, VendorLicenseCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], VendorLicenseCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a VendorLicense.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {VendorLicenseAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends VendorLicenseAggregateArgs>(args: Subset<T, VendorLicenseAggregateArgs>): Prisma.PrismaPromise<GetVendorLicenseAggregateType<T>>

    /**
     * Group by VendorLicense.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {VendorLicenseGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends VendorLicenseGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: VendorLicenseGroupByArgs['orderBy'] }
        : { orderBy?: VendorLicenseGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, VendorLicenseGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetVendorLicenseGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the VendorLicense model
   */
  readonly fields: VendorLicenseFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for VendorLicense.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__VendorLicenseClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    installs<T extends VendorLicense$installsArgs<ExtArgs> = {}>(args?: Subset<T, VendorLicense$installsArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$VendorInstallPayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the VendorLicense model
   */
  interface VendorLicenseFieldRefs {
    readonly id: FieldRef<"VendorLicense", 'String'>
    readonly keyHash: FieldRef<"VendorLicense", 'String'>
    readonly keyPrefix: FieldRef<"VendorLicense", 'String'>
    readonly label: FieldRef<"VendorLicense", 'String'>
    readonly clientName: FieldRef<"VendorLicense", 'String'>
    readonly clientEmail: FieldRef<"VendorLicense", 'String'>
    readonly status: FieldRef<"VendorLicense", 'String'>
    readonly maxInstalls: FieldRef<"VendorLicense", 'Int'>
    readonly notes: FieldRef<"VendorLicense", 'String'>
    readonly createdAt: FieldRef<"VendorLicense", 'DateTime'>
    readonly revokedAt: FieldRef<"VendorLicense", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * VendorLicense findUnique
   */
  export type VendorLicenseFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the VendorLicense
     */
    select?: VendorLicenseSelect<ExtArgs> | null
    /**
     * Omit specific fields from the VendorLicense
     */
    omit?: VendorLicenseOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: VendorLicenseInclude<ExtArgs> | null
    /**
     * Filter, which VendorLicense to fetch.
     */
    where: VendorLicenseWhereUniqueInput
  }

  /**
   * VendorLicense findUniqueOrThrow
   */
  export type VendorLicenseFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the VendorLicense
     */
    select?: VendorLicenseSelect<ExtArgs> | null
    /**
     * Omit specific fields from the VendorLicense
     */
    omit?: VendorLicenseOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: VendorLicenseInclude<ExtArgs> | null
    /**
     * Filter, which VendorLicense to fetch.
     */
    where: VendorLicenseWhereUniqueInput
  }

  /**
   * VendorLicense findFirst
   */
  export type VendorLicenseFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the VendorLicense
     */
    select?: VendorLicenseSelect<ExtArgs> | null
    /**
     * Omit specific fields from the VendorLicense
     */
    omit?: VendorLicenseOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: VendorLicenseInclude<ExtArgs> | null
    /**
     * Filter, which VendorLicense to fetch.
     */
    where?: VendorLicenseWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of VendorLicenses to fetch.
     */
    orderBy?: VendorLicenseOrderByWithRelationInput | VendorLicenseOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for VendorLicenses.
     */
    cursor?: VendorLicenseWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` VendorLicenses from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` VendorLicenses.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of VendorLicenses.
     */
    distinct?: VendorLicenseScalarFieldEnum | VendorLicenseScalarFieldEnum[]
  }

  /**
   * VendorLicense findFirstOrThrow
   */
  export type VendorLicenseFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the VendorLicense
     */
    select?: VendorLicenseSelect<ExtArgs> | null
    /**
     * Omit specific fields from the VendorLicense
     */
    omit?: VendorLicenseOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: VendorLicenseInclude<ExtArgs> | null
    /**
     * Filter, which VendorLicense to fetch.
     */
    where?: VendorLicenseWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of VendorLicenses to fetch.
     */
    orderBy?: VendorLicenseOrderByWithRelationInput | VendorLicenseOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for VendorLicenses.
     */
    cursor?: VendorLicenseWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` VendorLicenses from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` VendorLicenses.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of VendorLicenses.
     */
    distinct?: VendorLicenseScalarFieldEnum | VendorLicenseScalarFieldEnum[]
  }

  /**
   * VendorLicense findMany
   */
  export type VendorLicenseFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the VendorLicense
     */
    select?: VendorLicenseSelect<ExtArgs> | null
    /**
     * Omit specific fields from the VendorLicense
     */
    omit?: VendorLicenseOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: VendorLicenseInclude<ExtArgs> | null
    /**
     * Filter, which VendorLicenses to fetch.
     */
    where?: VendorLicenseWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of VendorLicenses to fetch.
     */
    orderBy?: VendorLicenseOrderByWithRelationInput | VendorLicenseOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing VendorLicenses.
     */
    cursor?: VendorLicenseWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` VendorLicenses from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` VendorLicenses.
     */
    skip?: number
    distinct?: VendorLicenseScalarFieldEnum | VendorLicenseScalarFieldEnum[]
  }

  /**
   * VendorLicense create
   */
  export type VendorLicenseCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the VendorLicense
     */
    select?: VendorLicenseSelect<ExtArgs> | null
    /**
     * Omit specific fields from the VendorLicense
     */
    omit?: VendorLicenseOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: VendorLicenseInclude<ExtArgs> | null
    /**
     * The data needed to create a VendorLicense.
     */
    data: XOR<VendorLicenseCreateInput, VendorLicenseUncheckedCreateInput>
  }

  /**
   * VendorLicense createMany
   */
  export type VendorLicenseCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many VendorLicenses.
     */
    data: VendorLicenseCreateManyInput | VendorLicenseCreateManyInput[]
  }

  /**
   * VendorLicense createManyAndReturn
   */
  export type VendorLicenseCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the VendorLicense
     */
    select?: VendorLicenseSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the VendorLicense
     */
    omit?: VendorLicenseOmit<ExtArgs> | null
    /**
     * The data used to create many VendorLicenses.
     */
    data: VendorLicenseCreateManyInput | VendorLicenseCreateManyInput[]
  }

  /**
   * VendorLicense update
   */
  export type VendorLicenseUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the VendorLicense
     */
    select?: VendorLicenseSelect<ExtArgs> | null
    /**
     * Omit specific fields from the VendorLicense
     */
    omit?: VendorLicenseOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: VendorLicenseInclude<ExtArgs> | null
    /**
     * The data needed to update a VendorLicense.
     */
    data: XOR<VendorLicenseUpdateInput, VendorLicenseUncheckedUpdateInput>
    /**
     * Choose, which VendorLicense to update.
     */
    where: VendorLicenseWhereUniqueInput
  }

  /**
   * VendorLicense updateMany
   */
  export type VendorLicenseUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update VendorLicenses.
     */
    data: XOR<VendorLicenseUpdateManyMutationInput, VendorLicenseUncheckedUpdateManyInput>
    /**
     * Filter which VendorLicenses to update
     */
    where?: VendorLicenseWhereInput
    /**
     * Limit how many VendorLicenses to update.
     */
    limit?: number
  }

  /**
   * VendorLicense updateManyAndReturn
   */
  export type VendorLicenseUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the VendorLicense
     */
    select?: VendorLicenseSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the VendorLicense
     */
    omit?: VendorLicenseOmit<ExtArgs> | null
    /**
     * The data used to update VendorLicenses.
     */
    data: XOR<VendorLicenseUpdateManyMutationInput, VendorLicenseUncheckedUpdateManyInput>
    /**
     * Filter which VendorLicenses to update
     */
    where?: VendorLicenseWhereInput
    /**
     * Limit how many VendorLicenses to update.
     */
    limit?: number
  }

  /**
   * VendorLicense upsert
   */
  export type VendorLicenseUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the VendorLicense
     */
    select?: VendorLicenseSelect<ExtArgs> | null
    /**
     * Omit specific fields from the VendorLicense
     */
    omit?: VendorLicenseOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: VendorLicenseInclude<ExtArgs> | null
    /**
     * The filter to search for the VendorLicense to update in case it exists.
     */
    where: VendorLicenseWhereUniqueInput
    /**
     * In case the VendorLicense found by the `where` argument doesn't exist, create a new VendorLicense with this data.
     */
    create: XOR<VendorLicenseCreateInput, VendorLicenseUncheckedCreateInput>
    /**
     * In case the VendorLicense was found with the provided `where` argument, update it with this data.
     */
    update: XOR<VendorLicenseUpdateInput, VendorLicenseUncheckedUpdateInput>
  }

  /**
   * VendorLicense delete
   */
  export type VendorLicenseDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the VendorLicense
     */
    select?: VendorLicenseSelect<ExtArgs> | null
    /**
     * Omit specific fields from the VendorLicense
     */
    omit?: VendorLicenseOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: VendorLicenseInclude<ExtArgs> | null
    /**
     * Filter which VendorLicense to delete.
     */
    where: VendorLicenseWhereUniqueInput
  }

  /**
   * VendorLicense deleteMany
   */
  export type VendorLicenseDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which VendorLicenses to delete
     */
    where?: VendorLicenseWhereInput
    /**
     * Limit how many VendorLicenses to delete.
     */
    limit?: number
  }

  /**
   * VendorLicense.installs
   */
  export type VendorLicense$installsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the VendorInstall
     */
    select?: VendorInstallSelect<ExtArgs> | null
    /**
     * Omit specific fields from the VendorInstall
     */
    omit?: VendorInstallOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: VendorInstallInclude<ExtArgs> | null
    where?: VendorInstallWhereInput
    orderBy?: VendorInstallOrderByWithRelationInput | VendorInstallOrderByWithRelationInput[]
    cursor?: VendorInstallWhereUniqueInput
    take?: number
    skip?: number
    distinct?: VendorInstallScalarFieldEnum | VendorInstallScalarFieldEnum[]
  }

  /**
   * VendorLicense without action
   */
  export type VendorLicenseDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the VendorLicense
     */
    select?: VendorLicenseSelect<ExtArgs> | null
    /**
     * Omit specific fields from the VendorLicense
     */
    omit?: VendorLicenseOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: VendorLicenseInclude<ExtArgs> | null
  }


  /**
   * Model VendorInstall
   */

  export type AggregateVendorInstall = {
    _count: VendorInstallCountAggregateOutputType | null
    _avg: VendorInstallAvgAggregateOutputType | null
    _sum: VendorInstallSumAggregateOutputType | null
    _min: VendorInstallMinAggregateOutputType | null
    _max: VendorInstallMaxAggregateOutputType | null
  }

  export type VendorInstallAvgAggregateOutputType = {
    tenantCount: number | null
  }

  export type VendorInstallSumAggregateOutputType = {
    tenantCount: number | null
  }

  export type VendorInstallMinAggregateOutputType = {
    id: string | null
    licenseId: string | null
    installId: string | null
    domain: string | null
    operatorEmail: string | null
    appVersion: string | null
    tenantCount: number | null
    lastSeenAt: Date | null
    createdAt: Date | null
  }

  export type VendorInstallMaxAggregateOutputType = {
    id: string | null
    licenseId: string | null
    installId: string | null
    domain: string | null
    operatorEmail: string | null
    appVersion: string | null
    tenantCount: number | null
    lastSeenAt: Date | null
    createdAt: Date | null
  }

  export type VendorInstallCountAggregateOutputType = {
    id: number
    licenseId: number
    installId: number
    domain: number
    operatorEmail: number
    appVersion: number
    tenantCount: number
    lastSeenAt: number
    createdAt: number
    _all: number
  }


  export type VendorInstallAvgAggregateInputType = {
    tenantCount?: true
  }

  export type VendorInstallSumAggregateInputType = {
    tenantCount?: true
  }

  export type VendorInstallMinAggregateInputType = {
    id?: true
    licenseId?: true
    installId?: true
    domain?: true
    operatorEmail?: true
    appVersion?: true
    tenantCount?: true
    lastSeenAt?: true
    createdAt?: true
  }

  export type VendorInstallMaxAggregateInputType = {
    id?: true
    licenseId?: true
    installId?: true
    domain?: true
    operatorEmail?: true
    appVersion?: true
    tenantCount?: true
    lastSeenAt?: true
    createdAt?: true
  }

  export type VendorInstallCountAggregateInputType = {
    id?: true
    licenseId?: true
    installId?: true
    domain?: true
    operatorEmail?: true
    appVersion?: true
    tenantCount?: true
    lastSeenAt?: true
    createdAt?: true
    _all?: true
  }

  export type VendorInstallAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which VendorInstall to aggregate.
     */
    where?: VendorInstallWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of VendorInstalls to fetch.
     */
    orderBy?: VendorInstallOrderByWithRelationInput | VendorInstallOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: VendorInstallWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` VendorInstalls from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` VendorInstalls.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned VendorInstalls
    **/
    _count?: true | VendorInstallCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to average
    **/
    _avg?: VendorInstallAvgAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to sum
    **/
    _sum?: VendorInstallSumAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: VendorInstallMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: VendorInstallMaxAggregateInputType
  }

  export type GetVendorInstallAggregateType<T extends VendorInstallAggregateArgs> = {
        [P in keyof T & keyof AggregateVendorInstall]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateVendorInstall[P]>
      : GetScalarType<T[P], AggregateVendorInstall[P]>
  }




  export type VendorInstallGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: VendorInstallWhereInput
    orderBy?: VendorInstallOrderByWithAggregationInput | VendorInstallOrderByWithAggregationInput[]
    by: VendorInstallScalarFieldEnum[] | VendorInstallScalarFieldEnum
    having?: VendorInstallScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: VendorInstallCountAggregateInputType | true
    _avg?: VendorInstallAvgAggregateInputType
    _sum?: VendorInstallSumAggregateInputType
    _min?: VendorInstallMinAggregateInputType
    _max?: VendorInstallMaxAggregateInputType
  }

  export type VendorInstallGroupByOutputType = {
    id: string
    licenseId: string
    installId: string
    domain: string
    operatorEmail: string | null
    appVersion: string | null
    tenantCount: number
    lastSeenAt: Date
    createdAt: Date
    _count: VendorInstallCountAggregateOutputType | null
    _avg: VendorInstallAvgAggregateOutputType | null
    _sum: VendorInstallSumAggregateOutputType | null
    _min: VendorInstallMinAggregateOutputType | null
    _max: VendorInstallMaxAggregateOutputType | null
  }

  type GetVendorInstallGroupByPayload<T extends VendorInstallGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<VendorInstallGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof VendorInstallGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], VendorInstallGroupByOutputType[P]>
            : GetScalarType<T[P], VendorInstallGroupByOutputType[P]>
        }
      >
    >


  export type VendorInstallSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    licenseId?: boolean
    installId?: boolean
    domain?: boolean
    operatorEmail?: boolean
    appVersion?: boolean
    tenantCount?: boolean
    lastSeenAt?: boolean
    createdAt?: boolean
    license?: boolean | VendorLicenseDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["vendorInstall"]>

  export type VendorInstallSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    licenseId?: boolean
    installId?: boolean
    domain?: boolean
    operatorEmail?: boolean
    appVersion?: boolean
    tenantCount?: boolean
    lastSeenAt?: boolean
    createdAt?: boolean
    license?: boolean | VendorLicenseDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["vendorInstall"]>

  export type VendorInstallSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    licenseId?: boolean
    installId?: boolean
    domain?: boolean
    operatorEmail?: boolean
    appVersion?: boolean
    tenantCount?: boolean
    lastSeenAt?: boolean
    createdAt?: boolean
    license?: boolean | VendorLicenseDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["vendorInstall"]>

  export type VendorInstallSelectScalar = {
    id?: boolean
    licenseId?: boolean
    installId?: boolean
    domain?: boolean
    operatorEmail?: boolean
    appVersion?: boolean
    tenantCount?: boolean
    lastSeenAt?: boolean
    createdAt?: boolean
  }

  export type VendorInstallOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "licenseId" | "installId" | "domain" | "operatorEmail" | "appVersion" | "tenantCount" | "lastSeenAt" | "createdAt", ExtArgs["result"]["vendorInstall"]>
  export type VendorInstallInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    license?: boolean | VendorLicenseDefaultArgs<ExtArgs>
  }
  export type VendorInstallIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    license?: boolean | VendorLicenseDefaultArgs<ExtArgs>
  }
  export type VendorInstallIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    license?: boolean | VendorLicenseDefaultArgs<ExtArgs>
  }

  export type $VendorInstallPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "VendorInstall"
    objects: {
      license: Prisma.$VendorLicensePayload<ExtArgs>
    }
    scalars: $Extensions.GetPayloadResult<{
      id: string
      licenseId: string
      installId: string
      domain: string
      operatorEmail: string | null
      appVersion: string | null
      tenantCount: number
      lastSeenAt: Date
      createdAt: Date
    }, ExtArgs["result"]["vendorInstall"]>
    composites: {}
  }

  type VendorInstallGetPayload<S extends boolean | null | undefined | VendorInstallDefaultArgs> = $Result.GetResult<Prisma.$VendorInstallPayload, S>

  type VendorInstallCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<VendorInstallFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: VendorInstallCountAggregateInputType | true
    }

  export interface VendorInstallDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['VendorInstall'], meta: { name: 'VendorInstall' } }
    /**
     * Find zero or one VendorInstall that matches the filter.
     * @param {VendorInstallFindUniqueArgs} args - Arguments to find a VendorInstall
     * @example
     * // Get one VendorInstall
     * const vendorInstall = await prisma.vendorInstall.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends VendorInstallFindUniqueArgs>(args: SelectSubset<T, VendorInstallFindUniqueArgs<ExtArgs>>): Prisma__VendorInstallClient<$Result.GetResult<Prisma.$VendorInstallPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one VendorInstall that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {VendorInstallFindUniqueOrThrowArgs} args - Arguments to find a VendorInstall
     * @example
     * // Get one VendorInstall
     * const vendorInstall = await prisma.vendorInstall.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends VendorInstallFindUniqueOrThrowArgs>(args: SelectSubset<T, VendorInstallFindUniqueOrThrowArgs<ExtArgs>>): Prisma__VendorInstallClient<$Result.GetResult<Prisma.$VendorInstallPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first VendorInstall that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {VendorInstallFindFirstArgs} args - Arguments to find a VendorInstall
     * @example
     * // Get one VendorInstall
     * const vendorInstall = await prisma.vendorInstall.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends VendorInstallFindFirstArgs>(args?: SelectSubset<T, VendorInstallFindFirstArgs<ExtArgs>>): Prisma__VendorInstallClient<$Result.GetResult<Prisma.$VendorInstallPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first VendorInstall that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {VendorInstallFindFirstOrThrowArgs} args - Arguments to find a VendorInstall
     * @example
     * // Get one VendorInstall
     * const vendorInstall = await prisma.vendorInstall.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends VendorInstallFindFirstOrThrowArgs>(args?: SelectSubset<T, VendorInstallFindFirstOrThrowArgs<ExtArgs>>): Prisma__VendorInstallClient<$Result.GetResult<Prisma.$VendorInstallPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more VendorInstalls that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {VendorInstallFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all VendorInstalls
     * const vendorInstalls = await prisma.vendorInstall.findMany()
     * 
     * // Get first 10 VendorInstalls
     * const vendorInstalls = await prisma.vendorInstall.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const vendorInstallWithIdOnly = await prisma.vendorInstall.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends VendorInstallFindManyArgs>(args?: SelectSubset<T, VendorInstallFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$VendorInstallPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a VendorInstall.
     * @param {VendorInstallCreateArgs} args - Arguments to create a VendorInstall.
     * @example
     * // Create one VendorInstall
     * const VendorInstall = await prisma.vendorInstall.create({
     *   data: {
     *     // ... data to create a VendorInstall
     *   }
     * })
     * 
     */
    create<T extends VendorInstallCreateArgs>(args: SelectSubset<T, VendorInstallCreateArgs<ExtArgs>>): Prisma__VendorInstallClient<$Result.GetResult<Prisma.$VendorInstallPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many VendorInstalls.
     * @param {VendorInstallCreateManyArgs} args - Arguments to create many VendorInstalls.
     * @example
     * // Create many VendorInstalls
     * const vendorInstall = await prisma.vendorInstall.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends VendorInstallCreateManyArgs>(args?: SelectSubset<T, VendorInstallCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many VendorInstalls and returns the data saved in the database.
     * @param {VendorInstallCreateManyAndReturnArgs} args - Arguments to create many VendorInstalls.
     * @example
     * // Create many VendorInstalls
     * const vendorInstall = await prisma.vendorInstall.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many VendorInstalls and only return the `id`
     * const vendorInstallWithIdOnly = await prisma.vendorInstall.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends VendorInstallCreateManyAndReturnArgs>(args?: SelectSubset<T, VendorInstallCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$VendorInstallPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a VendorInstall.
     * @param {VendorInstallDeleteArgs} args - Arguments to delete one VendorInstall.
     * @example
     * // Delete one VendorInstall
     * const VendorInstall = await prisma.vendorInstall.delete({
     *   where: {
     *     // ... filter to delete one VendorInstall
     *   }
     * })
     * 
     */
    delete<T extends VendorInstallDeleteArgs>(args: SelectSubset<T, VendorInstallDeleteArgs<ExtArgs>>): Prisma__VendorInstallClient<$Result.GetResult<Prisma.$VendorInstallPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one VendorInstall.
     * @param {VendorInstallUpdateArgs} args - Arguments to update one VendorInstall.
     * @example
     * // Update one VendorInstall
     * const vendorInstall = await prisma.vendorInstall.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends VendorInstallUpdateArgs>(args: SelectSubset<T, VendorInstallUpdateArgs<ExtArgs>>): Prisma__VendorInstallClient<$Result.GetResult<Prisma.$VendorInstallPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more VendorInstalls.
     * @param {VendorInstallDeleteManyArgs} args - Arguments to filter VendorInstalls to delete.
     * @example
     * // Delete a few VendorInstalls
     * const { count } = await prisma.vendorInstall.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends VendorInstallDeleteManyArgs>(args?: SelectSubset<T, VendorInstallDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more VendorInstalls.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {VendorInstallUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many VendorInstalls
     * const vendorInstall = await prisma.vendorInstall.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends VendorInstallUpdateManyArgs>(args: SelectSubset<T, VendorInstallUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more VendorInstalls and returns the data updated in the database.
     * @param {VendorInstallUpdateManyAndReturnArgs} args - Arguments to update many VendorInstalls.
     * @example
     * // Update many VendorInstalls
     * const vendorInstall = await prisma.vendorInstall.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more VendorInstalls and only return the `id`
     * const vendorInstallWithIdOnly = await prisma.vendorInstall.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends VendorInstallUpdateManyAndReturnArgs>(args: SelectSubset<T, VendorInstallUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$VendorInstallPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one VendorInstall.
     * @param {VendorInstallUpsertArgs} args - Arguments to update or create a VendorInstall.
     * @example
     * // Update or create a VendorInstall
     * const vendorInstall = await prisma.vendorInstall.upsert({
     *   create: {
     *     // ... data to create a VendorInstall
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the VendorInstall we want to update
     *   }
     * })
     */
    upsert<T extends VendorInstallUpsertArgs>(args: SelectSubset<T, VendorInstallUpsertArgs<ExtArgs>>): Prisma__VendorInstallClient<$Result.GetResult<Prisma.$VendorInstallPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of VendorInstalls.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {VendorInstallCountArgs} args - Arguments to filter VendorInstalls to count.
     * @example
     * // Count the number of VendorInstalls
     * const count = await prisma.vendorInstall.count({
     *   where: {
     *     // ... the filter for the VendorInstalls we want to count
     *   }
     * })
    **/
    count<T extends VendorInstallCountArgs>(
      args?: Subset<T, VendorInstallCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], VendorInstallCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a VendorInstall.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {VendorInstallAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends VendorInstallAggregateArgs>(args: Subset<T, VendorInstallAggregateArgs>): Prisma.PrismaPromise<GetVendorInstallAggregateType<T>>

    /**
     * Group by VendorInstall.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {VendorInstallGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends VendorInstallGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: VendorInstallGroupByArgs['orderBy'] }
        : { orderBy?: VendorInstallGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, VendorInstallGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetVendorInstallGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the VendorInstall model
   */
  readonly fields: VendorInstallFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for VendorInstall.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__VendorInstallClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    license<T extends VendorLicenseDefaultArgs<ExtArgs> = {}>(args?: Subset<T, VendorLicenseDefaultArgs<ExtArgs>>): Prisma__VendorLicenseClient<$Result.GetResult<Prisma.$VendorLicensePayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the VendorInstall model
   */
  interface VendorInstallFieldRefs {
    readonly id: FieldRef<"VendorInstall", 'String'>
    readonly licenseId: FieldRef<"VendorInstall", 'String'>
    readonly installId: FieldRef<"VendorInstall", 'String'>
    readonly domain: FieldRef<"VendorInstall", 'String'>
    readonly operatorEmail: FieldRef<"VendorInstall", 'String'>
    readonly appVersion: FieldRef<"VendorInstall", 'String'>
    readonly tenantCount: FieldRef<"VendorInstall", 'Int'>
    readonly lastSeenAt: FieldRef<"VendorInstall", 'DateTime'>
    readonly createdAt: FieldRef<"VendorInstall", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * VendorInstall findUnique
   */
  export type VendorInstallFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the VendorInstall
     */
    select?: VendorInstallSelect<ExtArgs> | null
    /**
     * Omit specific fields from the VendorInstall
     */
    omit?: VendorInstallOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: VendorInstallInclude<ExtArgs> | null
    /**
     * Filter, which VendorInstall to fetch.
     */
    where: VendorInstallWhereUniqueInput
  }

  /**
   * VendorInstall findUniqueOrThrow
   */
  export type VendorInstallFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the VendorInstall
     */
    select?: VendorInstallSelect<ExtArgs> | null
    /**
     * Omit specific fields from the VendorInstall
     */
    omit?: VendorInstallOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: VendorInstallInclude<ExtArgs> | null
    /**
     * Filter, which VendorInstall to fetch.
     */
    where: VendorInstallWhereUniqueInput
  }

  /**
   * VendorInstall findFirst
   */
  export type VendorInstallFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the VendorInstall
     */
    select?: VendorInstallSelect<ExtArgs> | null
    /**
     * Omit specific fields from the VendorInstall
     */
    omit?: VendorInstallOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: VendorInstallInclude<ExtArgs> | null
    /**
     * Filter, which VendorInstall to fetch.
     */
    where?: VendorInstallWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of VendorInstalls to fetch.
     */
    orderBy?: VendorInstallOrderByWithRelationInput | VendorInstallOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for VendorInstalls.
     */
    cursor?: VendorInstallWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` VendorInstalls from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` VendorInstalls.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of VendorInstalls.
     */
    distinct?: VendorInstallScalarFieldEnum | VendorInstallScalarFieldEnum[]
  }

  /**
   * VendorInstall findFirstOrThrow
   */
  export type VendorInstallFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the VendorInstall
     */
    select?: VendorInstallSelect<ExtArgs> | null
    /**
     * Omit specific fields from the VendorInstall
     */
    omit?: VendorInstallOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: VendorInstallInclude<ExtArgs> | null
    /**
     * Filter, which VendorInstall to fetch.
     */
    where?: VendorInstallWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of VendorInstalls to fetch.
     */
    orderBy?: VendorInstallOrderByWithRelationInput | VendorInstallOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for VendorInstalls.
     */
    cursor?: VendorInstallWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` VendorInstalls from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` VendorInstalls.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of VendorInstalls.
     */
    distinct?: VendorInstallScalarFieldEnum | VendorInstallScalarFieldEnum[]
  }

  /**
   * VendorInstall findMany
   */
  export type VendorInstallFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the VendorInstall
     */
    select?: VendorInstallSelect<ExtArgs> | null
    /**
     * Omit specific fields from the VendorInstall
     */
    omit?: VendorInstallOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: VendorInstallInclude<ExtArgs> | null
    /**
     * Filter, which VendorInstalls to fetch.
     */
    where?: VendorInstallWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of VendorInstalls to fetch.
     */
    orderBy?: VendorInstallOrderByWithRelationInput | VendorInstallOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing VendorInstalls.
     */
    cursor?: VendorInstallWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` VendorInstalls from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` VendorInstalls.
     */
    skip?: number
    distinct?: VendorInstallScalarFieldEnum | VendorInstallScalarFieldEnum[]
  }

  /**
   * VendorInstall create
   */
  export type VendorInstallCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the VendorInstall
     */
    select?: VendorInstallSelect<ExtArgs> | null
    /**
     * Omit specific fields from the VendorInstall
     */
    omit?: VendorInstallOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: VendorInstallInclude<ExtArgs> | null
    /**
     * The data needed to create a VendorInstall.
     */
    data: XOR<VendorInstallCreateInput, VendorInstallUncheckedCreateInput>
  }

  /**
   * VendorInstall createMany
   */
  export type VendorInstallCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many VendorInstalls.
     */
    data: VendorInstallCreateManyInput | VendorInstallCreateManyInput[]
  }

  /**
   * VendorInstall createManyAndReturn
   */
  export type VendorInstallCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the VendorInstall
     */
    select?: VendorInstallSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the VendorInstall
     */
    omit?: VendorInstallOmit<ExtArgs> | null
    /**
     * The data used to create many VendorInstalls.
     */
    data: VendorInstallCreateManyInput | VendorInstallCreateManyInput[]
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: VendorInstallIncludeCreateManyAndReturn<ExtArgs> | null
  }

  /**
   * VendorInstall update
   */
  export type VendorInstallUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the VendorInstall
     */
    select?: VendorInstallSelect<ExtArgs> | null
    /**
     * Omit specific fields from the VendorInstall
     */
    omit?: VendorInstallOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: VendorInstallInclude<ExtArgs> | null
    /**
     * The data needed to update a VendorInstall.
     */
    data: XOR<VendorInstallUpdateInput, VendorInstallUncheckedUpdateInput>
    /**
     * Choose, which VendorInstall to update.
     */
    where: VendorInstallWhereUniqueInput
  }

  /**
   * VendorInstall updateMany
   */
  export type VendorInstallUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update VendorInstalls.
     */
    data: XOR<VendorInstallUpdateManyMutationInput, VendorInstallUncheckedUpdateManyInput>
    /**
     * Filter which VendorInstalls to update
     */
    where?: VendorInstallWhereInput
    /**
     * Limit how many VendorInstalls to update.
     */
    limit?: number
  }

  /**
   * VendorInstall updateManyAndReturn
   */
  export type VendorInstallUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the VendorInstall
     */
    select?: VendorInstallSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the VendorInstall
     */
    omit?: VendorInstallOmit<ExtArgs> | null
    /**
     * The data used to update VendorInstalls.
     */
    data: XOR<VendorInstallUpdateManyMutationInput, VendorInstallUncheckedUpdateManyInput>
    /**
     * Filter which VendorInstalls to update
     */
    where?: VendorInstallWhereInput
    /**
     * Limit how many VendorInstalls to update.
     */
    limit?: number
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: VendorInstallIncludeUpdateManyAndReturn<ExtArgs> | null
  }

  /**
   * VendorInstall upsert
   */
  export type VendorInstallUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the VendorInstall
     */
    select?: VendorInstallSelect<ExtArgs> | null
    /**
     * Omit specific fields from the VendorInstall
     */
    omit?: VendorInstallOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: VendorInstallInclude<ExtArgs> | null
    /**
     * The filter to search for the VendorInstall to update in case it exists.
     */
    where: VendorInstallWhereUniqueInput
    /**
     * In case the VendorInstall found by the `where` argument doesn't exist, create a new VendorInstall with this data.
     */
    create: XOR<VendorInstallCreateInput, VendorInstallUncheckedCreateInput>
    /**
     * In case the VendorInstall was found with the provided `where` argument, update it with this data.
     */
    update: XOR<VendorInstallUpdateInput, VendorInstallUncheckedUpdateInput>
  }

  /**
   * VendorInstall delete
   */
  export type VendorInstallDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the VendorInstall
     */
    select?: VendorInstallSelect<ExtArgs> | null
    /**
     * Omit specific fields from the VendorInstall
     */
    omit?: VendorInstallOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: VendorInstallInclude<ExtArgs> | null
    /**
     * Filter which VendorInstall to delete.
     */
    where: VendorInstallWhereUniqueInput
  }

  /**
   * VendorInstall deleteMany
   */
  export type VendorInstallDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which VendorInstalls to delete
     */
    where?: VendorInstallWhereInput
    /**
     * Limit how many VendorInstalls to delete.
     */
    limit?: number
  }

  /**
   * VendorInstall without action
   */
  export type VendorInstallDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the VendorInstall
     */
    select?: VendorInstallSelect<ExtArgs> | null
    /**
     * Omit specific fields from the VendorInstall
     */
    omit?: VendorInstallOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: VendorInstallInclude<ExtArgs> | null
  }


  /**
   * Enums
   */

  export const TransactionIsolationLevel: {
    Serializable: 'Serializable'
  };

  export type TransactionIsolationLevel = (typeof TransactionIsolationLevel)[keyof typeof TransactionIsolationLevel]


  export const BlogPostScalarFieldEnum: {
    id: 'id',
    slug: 'slug',
    title: 'title',
    excerpt: 'excerpt',
    content: 'content',
    coverGradient: 'coverGradient',
    category: 'category',
    readTime: 'readTime',
    featured: 'featured',
    published: 'published',
    publishedAt: 'publishedAt',
    titleMk: 'titleMk',
    excerptMk: 'excerptMk',
    contentMk: 'contentMk',
    categoryMk: 'categoryMk',
    readTimeMk: 'readTimeMk',
    createdAt: 'createdAt',
    updatedAt: 'updatedAt'
  };

  export type BlogPostScalarFieldEnum = (typeof BlogPostScalarFieldEnum)[keyof typeof BlogPostScalarFieldEnum]


  export const AdminSessionScalarFieldEnum: {
    id: 'id',
    token: 'token',
    expiresAt: 'expiresAt',
    createdAt: 'createdAt'
  };

  export type AdminSessionScalarFieldEnum = (typeof AdminSessionScalarFieldEnum)[keyof typeof AdminSessionScalarFieldEnum]


  export const PlatformTenantScalarFieldEnum: {
    id: 'id',
    name: 'name',
    slug: 'slug',
    atsOrgId: 'atsOrgId',
    hrmsCompanyId: 'hrmsCompanyId',
    ownerUserId: 'ownerUserId',
    isSuspended: 'isSuspended',
    suspendedAt: 'suspendedAt',
    atsPlan: 'atsPlan',
    hrmsPlan: 'hrmsPlan',
    createdAt: 'createdAt',
    updatedAt: 'updatedAt'
  };

  export type PlatformTenantScalarFieldEnum = (typeof PlatformTenantScalarFieldEnum)[keyof typeof PlatformTenantScalarFieldEnum]


  export const PlatformIntegrationConnectionScalarFieldEnum: {
    id: 'id',
    platformTenantId: 'platformTenantId',
    provider: 'provider',
    app: 'app',
    status: 'status',
    enabled: 'enabled',
    hasToken: 'hasToken',
    externalId: 'externalId',
    lastSyncedAt: 'lastSyncedAt',
    lastError: 'lastError',
    metadataJson: 'metadataJson',
    createdAt: 'createdAt',
    updatedAt: 'updatedAt'
  };

  export type PlatformIntegrationConnectionScalarFieldEnum = (typeof PlatformIntegrationConnectionScalarFieldEnum)[keyof typeof PlatformIntegrationConnectionScalarFieldEnum]


  export const PlatformSsoConfigScalarFieldEnum: {
    id: 'id',
    platformTenantId: 'platformTenantId',
    provider: 'provider',
    enabled: 'enabled',
    autoProvision: 'autoProvision',
    domain: 'domain',
    enforceSso: 'enforceSso',
    metadataJson: 'metadataJson',
    createdAt: 'createdAt',
    updatedAt: 'updatedAt'
  };

  export type PlatformSsoConfigScalarFieldEnum = (typeof PlatformSsoConfigScalarFieldEnum)[keyof typeof PlatformSsoConfigScalarFieldEnum]


  export const PlatformDataResidencyScalarFieldEnum: {
    id: 'id',
    platformTenantId: 'platformTenantId',
    primaryRegion: 'primaryRegion',
    backupRegion: 'backupRegion',
    complianceJson: 'complianceJson',
    createdAt: 'createdAt',
    updatedAt: 'updatedAt'
  };

  export type PlatformDataResidencyScalarFieldEnum = (typeof PlatformDataResidencyScalarFieldEnum)[keyof typeof PlatformDataResidencyScalarFieldEnum]


  export const PlatformUserScalarFieldEnum: {
    id: 'id',
    email: 'email',
    passwordHash: 'passwordHash',
    name: 'name',
    platformTenantId: 'platformTenantId',
    atsUserId: 'atsUserId',
    hrmsAuthUserId: 'hrmsAuthUserId',
    role: 'role',
    isActive: 'isActive',
    mustChangePassword: 'mustChangePassword',
    inviteToken: 'inviteToken',
    inviteTokenExpiry: 'inviteTokenExpiry',
    tokenVersion: 'tokenVersion',
    lastLoginAt: 'lastLoginAt',
    createdAt: 'createdAt',
    updatedAt: 'updatedAt'
  };

  export type PlatformUserScalarFieldEnum = (typeof PlatformUserScalarFieldEnum)[keyof typeof PlatformUserScalarFieldEnum]


  export const PlatformUserSessionScalarFieldEnum: {
    id: 'id',
    userId: 'userId',
    ipAddress: 'ipAddress',
    userAgent: 'userAgent',
    createdAt: 'createdAt',
    lastSeenAt: 'lastSeenAt',
    expiresAt: 'expiresAt',
    revokedAt: 'revokedAt'
  };

  export type PlatformUserSessionScalarFieldEnum = (typeof PlatformUserSessionScalarFieldEnum)[keyof typeof PlatformUserSessionScalarFieldEnum]


  export const PlatformIpAllowlistScalarFieldEnum: {
    id: 'id',
    platformTenantId: 'platformTenantId',
    cidr: 'cidr',
    label: 'label',
    createdBy: 'createdBy',
    createdAt: 'createdAt'
  };

  export type PlatformIpAllowlistScalarFieldEnum = (typeof PlatformIpAllowlistScalarFieldEnum)[keyof typeof PlatformIpAllowlistScalarFieldEnum]


  export const PlatformAuditLogScalarFieldEnum: {
    id: 'id',
    action: 'action',
    app: 'app',
    performedBy: 'performedBy',
    performedByEmail: 'performedByEmail',
    targetTenantId: 'targetTenantId',
    targetTenantName: 'targetTenantName',
    metadata: 'metadata',
    createdAt: 'createdAt'
  };

  export type PlatformAuditLogScalarFieldEnum = (typeof PlatformAuditLogScalarFieldEnum)[keyof typeof PlatformAuditLogScalarFieldEnum]


  export const VendorLicenseScalarFieldEnum: {
    id: 'id',
    keyHash: 'keyHash',
    keyPrefix: 'keyPrefix',
    label: 'label',
    clientName: 'clientName',
    clientEmail: 'clientEmail',
    status: 'status',
    maxInstalls: 'maxInstalls',
    notes: 'notes',
    createdAt: 'createdAt',
    revokedAt: 'revokedAt'
  };

  export type VendorLicenseScalarFieldEnum = (typeof VendorLicenseScalarFieldEnum)[keyof typeof VendorLicenseScalarFieldEnum]


  export const VendorInstallScalarFieldEnum: {
    id: 'id',
    licenseId: 'licenseId',
    installId: 'installId',
    domain: 'domain',
    operatorEmail: 'operatorEmail',
    appVersion: 'appVersion',
    tenantCount: 'tenantCount',
    lastSeenAt: 'lastSeenAt',
    createdAt: 'createdAt'
  };

  export type VendorInstallScalarFieldEnum = (typeof VendorInstallScalarFieldEnum)[keyof typeof VendorInstallScalarFieldEnum]


  export const SortOrder: {
    asc: 'asc',
    desc: 'desc'
  };

  export type SortOrder = (typeof SortOrder)[keyof typeof SortOrder]


  export const NullsOrder: {
    first: 'first',
    last: 'last'
  };

  export type NullsOrder = (typeof NullsOrder)[keyof typeof NullsOrder]


  /**
   * Field references
   */


  /**
   * Reference to a field of type 'String'
   */
  export type StringFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'String'>
    


  /**
   * Reference to a field of type 'Boolean'
   */
  export type BooleanFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Boolean'>
    


  /**
   * Reference to a field of type 'DateTime'
   */
  export type DateTimeFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'DateTime'>
    


  /**
   * Reference to a field of type 'Int'
   */
  export type IntFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Int'>
    


  /**
   * Reference to a field of type 'Float'
   */
  export type FloatFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Float'>
    
  /**
   * Deep Input Types
   */


  export type BlogPostWhereInput = {
    AND?: BlogPostWhereInput | BlogPostWhereInput[]
    OR?: BlogPostWhereInput[]
    NOT?: BlogPostWhereInput | BlogPostWhereInput[]
    id?: StringFilter<"BlogPost"> | string
    slug?: StringFilter<"BlogPost"> | string
    title?: StringFilter<"BlogPost"> | string
    excerpt?: StringFilter<"BlogPost"> | string
    content?: StringFilter<"BlogPost"> | string
    coverGradient?: StringFilter<"BlogPost"> | string
    category?: StringFilter<"BlogPost"> | string
    readTime?: StringFilter<"BlogPost"> | string
    featured?: BoolFilter<"BlogPost"> | boolean
    published?: BoolFilter<"BlogPost"> | boolean
    publishedAt?: DateTimeNullableFilter<"BlogPost"> | Date | string | null
    titleMk?: StringNullableFilter<"BlogPost"> | string | null
    excerptMk?: StringNullableFilter<"BlogPost"> | string | null
    contentMk?: StringNullableFilter<"BlogPost"> | string | null
    categoryMk?: StringNullableFilter<"BlogPost"> | string | null
    readTimeMk?: StringNullableFilter<"BlogPost"> | string | null
    createdAt?: DateTimeFilter<"BlogPost"> | Date | string
    updatedAt?: DateTimeFilter<"BlogPost"> | Date | string
  }

  export type BlogPostOrderByWithRelationInput = {
    id?: SortOrder
    slug?: SortOrder
    title?: SortOrder
    excerpt?: SortOrder
    content?: SortOrder
    coverGradient?: SortOrder
    category?: SortOrder
    readTime?: SortOrder
    featured?: SortOrder
    published?: SortOrder
    publishedAt?: SortOrderInput | SortOrder
    titleMk?: SortOrderInput | SortOrder
    excerptMk?: SortOrderInput | SortOrder
    contentMk?: SortOrderInput | SortOrder
    categoryMk?: SortOrderInput | SortOrder
    readTimeMk?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type BlogPostWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    slug?: string
    AND?: BlogPostWhereInput | BlogPostWhereInput[]
    OR?: BlogPostWhereInput[]
    NOT?: BlogPostWhereInput | BlogPostWhereInput[]
    title?: StringFilter<"BlogPost"> | string
    excerpt?: StringFilter<"BlogPost"> | string
    content?: StringFilter<"BlogPost"> | string
    coverGradient?: StringFilter<"BlogPost"> | string
    category?: StringFilter<"BlogPost"> | string
    readTime?: StringFilter<"BlogPost"> | string
    featured?: BoolFilter<"BlogPost"> | boolean
    published?: BoolFilter<"BlogPost"> | boolean
    publishedAt?: DateTimeNullableFilter<"BlogPost"> | Date | string | null
    titleMk?: StringNullableFilter<"BlogPost"> | string | null
    excerptMk?: StringNullableFilter<"BlogPost"> | string | null
    contentMk?: StringNullableFilter<"BlogPost"> | string | null
    categoryMk?: StringNullableFilter<"BlogPost"> | string | null
    readTimeMk?: StringNullableFilter<"BlogPost"> | string | null
    createdAt?: DateTimeFilter<"BlogPost"> | Date | string
    updatedAt?: DateTimeFilter<"BlogPost"> | Date | string
  }, "id" | "slug">

  export type BlogPostOrderByWithAggregationInput = {
    id?: SortOrder
    slug?: SortOrder
    title?: SortOrder
    excerpt?: SortOrder
    content?: SortOrder
    coverGradient?: SortOrder
    category?: SortOrder
    readTime?: SortOrder
    featured?: SortOrder
    published?: SortOrder
    publishedAt?: SortOrderInput | SortOrder
    titleMk?: SortOrderInput | SortOrder
    excerptMk?: SortOrderInput | SortOrder
    contentMk?: SortOrderInput | SortOrder
    categoryMk?: SortOrderInput | SortOrder
    readTimeMk?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    _count?: BlogPostCountOrderByAggregateInput
    _max?: BlogPostMaxOrderByAggregateInput
    _min?: BlogPostMinOrderByAggregateInput
  }

  export type BlogPostScalarWhereWithAggregatesInput = {
    AND?: BlogPostScalarWhereWithAggregatesInput | BlogPostScalarWhereWithAggregatesInput[]
    OR?: BlogPostScalarWhereWithAggregatesInput[]
    NOT?: BlogPostScalarWhereWithAggregatesInput | BlogPostScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"BlogPost"> | string
    slug?: StringWithAggregatesFilter<"BlogPost"> | string
    title?: StringWithAggregatesFilter<"BlogPost"> | string
    excerpt?: StringWithAggregatesFilter<"BlogPost"> | string
    content?: StringWithAggregatesFilter<"BlogPost"> | string
    coverGradient?: StringWithAggregatesFilter<"BlogPost"> | string
    category?: StringWithAggregatesFilter<"BlogPost"> | string
    readTime?: StringWithAggregatesFilter<"BlogPost"> | string
    featured?: BoolWithAggregatesFilter<"BlogPost"> | boolean
    published?: BoolWithAggregatesFilter<"BlogPost"> | boolean
    publishedAt?: DateTimeNullableWithAggregatesFilter<"BlogPost"> | Date | string | null
    titleMk?: StringNullableWithAggregatesFilter<"BlogPost"> | string | null
    excerptMk?: StringNullableWithAggregatesFilter<"BlogPost"> | string | null
    contentMk?: StringNullableWithAggregatesFilter<"BlogPost"> | string | null
    categoryMk?: StringNullableWithAggregatesFilter<"BlogPost"> | string | null
    readTimeMk?: StringNullableWithAggregatesFilter<"BlogPost"> | string | null
    createdAt?: DateTimeWithAggregatesFilter<"BlogPost"> | Date | string
    updatedAt?: DateTimeWithAggregatesFilter<"BlogPost"> | Date | string
  }

  export type AdminSessionWhereInput = {
    AND?: AdminSessionWhereInput | AdminSessionWhereInput[]
    OR?: AdminSessionWhereInput[]
    NOT?: AdminSessionWhereInput | AdminSessionWhereInput[]
    id?: StringFilter<"AdminSession"> | string
    token?: StringFilter<"AdminSession"> | string
    expiresAt?: DateTimeFilter<"AdminSession"> | Date | string
    createdAt?: DateTimeFilter<"AdminSession"> | Date | string
  }

  export type AdminSessionOrderByWithRelationInput = {
    id?: SortOrder
    token?: SortOrder
    expiresAt?: SortOrder
    createdAt?: SortOrder
  }

  export type AdminSessionWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    token?: string
    AND?: AdminSessionWhereInput | AdminSessionWhereInput[]
    OR?: AdminSessionWhereInput[]
    NOT?: AdminSessionWhereInput | AdminSessionWhereInput[]
    expiresAt?: DateTimeFilter<"AdminSession"> | Date | string
    createdAt?: DateTimeFilter<"AdminSession"> | Date | string
  }, "id" | "token">

  export type AdminSessionOrderByWithAggregationInput = {
    id?: SortOrder
    token?: SortOrder
    expiresAt?: SortOrder
    createdAt?: SortOrder
    _count?: AdminSessionCountOrderByAggregateInput
    _max?: AdminSessionMaxOrderByAggregateInput
    _min?: AdminSessionMinOrderByAggregateInput
  }

  export type AdminSessionScalarWhereWithAggregatesInput = {
    AND?: AdminSessionScalarWhereWithAggregatesInput | AdminSessionScalarWhereWithAggregatesInput[]
    OR?: AdminSessionScalarWhereWithAggregatesInput[]
    NOT?: AdminSessionScalarWhereWithAggregatesInput | AdminSessionScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"AdminSession"> | string
    token?: StringWithAggregatesFilter<"AdminSession"> | string
    expiresAt?: DateTimeWithAggregatesFilter<"AdminSession"> | Date | string
    createdAt?: DateTimeWithAggregatesFilter<"AdminSession"> | Date | string
  }

  export type PlatformTenantWhereInput = {
    AND?: PlatformTenantWhereInput | PlatformTenantWhereInput[]
    OR?: PlatformTenantWhereInput[]
    NOT?: PlatformTenantWhereInput | PlatformTenantWhereInput[]
    id?: StringFilter<"PlatformTenant"> | string
    name?: StringFilter<"PlatformTenant"> | string
    slug?: StringFilter<"PlatformTenant"> | string
    atsOrgId?: StringNullableFilter<"PlatformTenant"> | string | null
    hrmsCompanyId?: StringNullableFilter<"PlatformTenant"> | string | null
    ownerUserId?: StringNullableFilter<"PlatformTenant"> | string | null
    isSuspended?: BoolFilter<"PlatformTenant"> | boolean
    suspendedAt?: DateTimeNullableFilter<"PlatformTenant"> | Date | string | null
    atsPlan?: StringFilter<"PlatformTenant"> | string
    hrmsPlan?: StringFilter<"PlatformTenant"> | string
    createdAt?: DateTimeFilter<"PlatformTenant"> | Date | string
    updatedAt?: DateTimeFilter<"PlatformTenant"> | Date | string
    users?: PlatformUserListRelationFilter
    integrations?: PlatformIntegrationConnectionListRelationFilter
    ssoConfig?: XOR<PlatformSsoConfigNullableScalarRelationFilter, PlatformSsoConfigWhereInput> | null
    dataResidency?: XOR<PlatformDataResidencyNullableScalarRelationFilter, PlatformDataResidencyWhereInput> | null
    ipAllowlist?: PlatformIpAllowlistListRelationFilter
  }

  export type PlatformTenantOrderByWithRelationInput = {
    id?: SortOrder
    name?: SortOrder
    slug?: SortOrder
    atsOrgId?: SortOrderInput | SortOrder
    hrmsCompanyId?: SortOrderInput | SortOrder
    ownerUserId?: SortOrderInput | SortOrder
    isSuspended?: SortOrder
    suspendedAt?: SortOrderInput | SortOrder
    atsPlan?: SortOrder
    hrmsPlan?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    users?: PlatformUserOrderByRelationAggregateInput
    integrations?: PlatformIntegrationConnectionOrderByRelationAggregateInput
    ssoConfig?: PlatformSsoConfigOrderByWithRelationInput
    dataResidency?: PlatformDataResidencyOrderByWithRelationInput
    ipAllowlist?: PlatformIpAllowlistOrderByRelationAggregateInput
  }

  export type PlatformTenantWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    slug?: string
    atsOrgId?: string
    hrmsCompanyId?: string
    ownerUserId?: string
    AND?: PlatformTenantWhereInput | PlatformTenantWhereInput[]
    OR?: PlatformTenantWhereInput[]
    NOT?: PlatformTenantWhereInput | PlatformTenantWhereInput[]
    name?: StringFilter<"PlatformTenant"> | string
    isSuspended?: BoolFilter<"PlatformTenant"> | boolean
    suspendedAt?: DateTimeNullableFilter<"PlatformTenant"> | Date | string | null
    atsPlan?: StringFilter<"PlatformTenant"> | string
    hrmsPlan?: StringFilter<"PlatformTenant"> | string
    createdAt?: DateTimeFilter<"PlatformTenant"> | Date | string
    updatedAt?: DateTimeFilter<"PlatformTenant"> | Date | string
    users?: PlatformUserListRelationFilter
    integrations?: PlatformIntegrationConnectionListRelationFilter
    ssoConfig?: XOR<PlatformSsoConfigNullableScalarRelationFilter, PlatformSsoConfigWhereInput> | null
    dataResidency?: XOR<PlatformDataResidencyNullableScalarRelationFilter, PlatformDataResidencyWhereInput> | null
    ipAllowlist?: PlatformIpAllowlistListRelationFilter
  }, "id" | "slug" | "atsOrgId" | "hrmsCompanyId" | "ownerUserId">

  export type PlatformTenantOrderByWithAggregationInput = {
    id?: SortOrder
    name?: SortOrder
    slug?: SortOrder
    atsOrgId?: SortOrderInput | SortOrder
    hrmsCompanyId?: SortOrderInput | SortOrder
    ownerUserId?: SortOrderInput | SortOrder
    isSuspended?: SortOrder
    suspendedAt?: SortOrderInput | SortOrder
    atsPlan?: SortOrder
    hrmsPlan?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    _count?: PlatformTenantCountOrderByAggregateInput
    _max?: PlatformTenantMaxOrderByAggregateInput
    _min?: PlatformTenantMinOrderByAggregateInput
  }

  export type PlatformTenantScalarWhereWithAggregatesInput = {
    AND?: PlatformTenantScalarWhereWithAggregatesInput | PlatformTenantScalarWhereWithAggregatesInput[]
    OR?: PlatformTenantScalarWhereWithAggregatesInput[]
    NOT?: PlatformTenantScalarWhereWithAggregatesInput | PlatformTenantScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"PlatformTenant"> | string
    name?: StringWithAggregatesFilter<"PlatformTenant"> | string
    slug?: StringWithAggregatesFilter<"PlatformTenant"> | string
    atsOrgId?: StringNullableWithAggregatesFilter<"PlatformTenant"> | string | null
    hrmsCompanyId?: StringNullableWithAggregatesFilter<"PlatformTenant"> | string | null
    ownerUserId?: StringNullableWithAggregatesFilter<"PlatformTenant"> | string | null
    isSuspended?: BoolWithAggregatesFilter<"PlatformTenant"> | boolean
    suspendedAt?: DateTimeNullableWithAggregatesFilter<"PlatformTenant"> | Date | string | null
    atsPlan?: StringWithAggregatesFilter<"PlatformTenant"> | string
    hrmsPlan?: StringWithAggregatesFilter<"PlatformTenant"> | string
    createdAt?: DateTimeWithAggregatesFilter<"PlatformTenant"> | Date | string
    updatedAt?: DateTimeWithAggregatesFilter<"PlatformTenant"> | Date | string
  }

  export type PlatformIntegrationConnectionWhereInput = {
    AND?: PlatformIntegrationConnectionWhereInput | PlatformIntegrationConnectionWhereInput[]
    OR?: PlatformIntegrationConnectionWhereInput[]
    NOT?: PlatformIntegrationConnectionWhereInput | PlatformIntegrationConnectionWhereInput[]
    id?: StringFilter<"PlatformIntegrationConnection"> | string
    platformTenantId?: StringFilter<"PlatformIntegrationConnection"> | string
    provider?: StringFilter<"PlatformIntegrationConnection"> | string
    app?: StringFilter<"PlatformIntegrationConnection"> | string
    status?: StringFilter<"PlatformIntegrationConnection"> | string
    enabled?: BoolFilter<"PlatformIntegrationConnection"> | boolean
    hasToken?: BoolFilter<"PlatformIntegrationConnection"> | boolean
    externalId?: StringNullableFilter<"PlatformIntegrationConnection"> | string | null
    lastSyncedAt?: DateTimeNullableFilter<"PlatformIntegrationConnection"> | Date | string | null
    lastError?: StringNullableFilter<"PlatformIntegrationConnection"> | string | null
    metadataJson?: StringNullableFilter<"PlatformIntegrationConnection"> | string | null
    createdAt?: DateTimeFilter<"PlatformIntegrationConnection"> | Date | string
    updatedAt?: DateTimeFilter<"PlatformIntegrationConnection"> | Date | string
    platformTenant?: XOR<PlatformTenantScalarRelationFilter, PlatformTenantWhereInput>
  }

  export type PlatformIntegrationConnectionOrderByWithRelationInput = {
    id?: SortOrder
    platformTenantId?: SortOrder
    provider?: SortOrder
    app?: SortOrder
    status?: SortOrder
    enabled?: SortOrder
    hasToken?: SortOrder
    externalId?: SortOrderInput | SortOrder
    lastSyncedAt?: SortOrderInput | SortOrder
    lastError?: SortOrderInput | SortOrder
    metadataJson?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    platformTenant?: PlatformTenantOrderByWithRelationInput
  }

  export type PlatformIntegrationConnectionWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    platformTenantId_provider_app?: PlatformIntegrationConnectionPlatformTenantIdProviderAppCompoundUniqueInput
    AND?: PlatformIntegrationConnectionWhereInput | PlatformIntegrationConnectionWhereInput[]
    OR?: PlatformIntegrationConnectionWhereInput[]
    NOT?: PlatformIntegrationConnectionWhereInput | PlatformIntegrationConnectionWhereInput[]
    platformTenantId?: StringFilter<"PlatformIntegrationConnection"> | string
    provider?: StringFilter<"PlatformIntegrationConnection"> | string
    app?: StringFilter<"PlatformIntegrationConnection"> | string
    status?: StringFilter<"PlatformIntegrationConnection"> | string
    enabled?: BoolFilter<"PlatformIntegrationConnection"> | boolean
    hasToken?: BoolFilter<"PlatformIntegrationConnection"> | boolean
    externalId?: StringNullableFilter<"PlatformIntegrationConnection"> | string | null
    lastSyncedAt?: DateTimeNullableFilter<"PlatformIntegrationConnection"> | Date | string | null
    lastError?: StringNullableFilter<"PlatformIntegrationConnection"> | string | null
    metadataJson?: StringNullableFilter<"PlatformIntegrationConnection"> | string | null
    createdAt?: DateTimeFilter<"PlatformIntegrationConnection"> | Date | string
    updatedAt?: DateTimeFilter<"PlatformIntegrationConnection"> | Date | string
    platformTenant?: XOR<PlatformTenantScalarRelationFilter, PlatformTenantWhereInput>
  }, "id" | "platformTenantId_provider_app">

  export type PlatformIntegrationConnectionOrderByWithAggregationInput = {
    id?: SortOrder
    platformTenantId?: SortOrder
    provider?: SortOrder
    app?: SortOrder
    status?: SortOrder
    enabled?: SortOrder
    hasToken?: SortOrder
    externalId?: SortOrderInput | SortOrder
    lastSyncedAt?: SortOrderInput | SortOrder
    lastError?: SortOrderInput | SortOrder
    metadataJson?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    _count?: PlatformIntegrationConnectionCountOrderByAggregateInput
    _max?: PlatformIntegrationConnectionMaxOrderByAggregateInput
    _min?: PlatformIntegrationConnectionMinOrderByAggregateInput
  }

  export type PlatformIntegrationConnectionScalarWhereWithAggregatesInput = {
    AND?: PlatformIntegrationConnectionScalarWhereWithAggregatesInput | PlatformIntegrationConnectionScalarWhereWithAggregatesInput[]
    OR?: PlatformIntegrationConnectionScalarWhereWithAggregatesInput[]
    NOT?: PlatformIntegrationConnectionScalarWhereWithAggregatesInput | PlatformIntegrationConnectionScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"PlatformIntegrationConnection"> | string
    platformTenantId?: StringWithAggregatesFilter<"PlatformIntegrationConnection"> | string
    provider?: StringWithAggregatesFilter<"PlatformIntegrationConnection"> | string
    app?: StringWithAggregatesFilter<"PlatformIntegrationConnection"> | string
    status?: StringWithAggregatesFilter<"PlatformIntegrationConnection"> | string
    enabled?: BoolWithAggregatesFilter<"PlatformIntegrationConnection"> | boolean
    hasToken?: BoolWithAggregatesFilter<"PlatformIntegrationConnection"> | boolean
    externalId?: StringNullableWithAggregatesFilter<"PlatformIntegrationConnection"> | string | null
    lastSyncedAt?: DateTimeNullableWithAggregatesFilter<"PlatformIntegrationConnection"> | Date | string | null
    lastError?: StringNullableWithAggregatesFilter<"PlatformIntegrationConnection"> | string | null
    metadataJson?: StringNullableWithAggregatesFilter<"PlatformIntegrationConnection"> | string | null
    createdAt?: DateTimeWithAggregatesFilter<"PlatformIntegrationConnection"> | Date | string
    updatedAt?: DateTimeWithAggregatesFilter<"PlatformIntegrationConnection"> | Date | string
  }

  export type PlatformSsoConfigWhereInput = {
    AND?: PlatformSsoConfigWhereInput | PlatformSsoConfigWhereInput[]
    OR?: PlatformSsoConfigWhereInput[]
    NOT?: PlatformSsoConfigWhereInput | PlatformSsoConfigWhereInput[]
    id?: StringFilter<"PlatformSsoConfig"> | string
    platformTenantId?: StringFilter<"PlatformSsoConfig"> | string
    provider?: StringFilter<"PlatformSsoConfig"> | string
    enabled?: BoolFilter<"PlatformSsoConfig"> | boolean
    autoProvision?: BoolFilter<"PlatformSsoConfig"> | boolean
    domain?: StringNullableFilter<"PlatformSsoConfig"> | string | null
    enforceSso?: BoolFilter<"PlatformSsoConfig"> | boolean
    metadataJson?: StringNullableFilter<"PlatformSsoConfig"> | string | null
    createdAt?: DateTimeFilter<"PlatformSsoConfig"> | Date | string
    updatedAt?: DateTimeFilter<"PlatformSsoConfig"> | Date | string
    platformTenant?: XOR<PlatformTenantScalarRelationFilter, PlatformTenantWhereInput>
  }

  export type PlatformSsoConfigOrderByWithRelationInput = {
    id?: SortOrder
    platformTenantId?: SortOrder
    provider?: SortOrder
    enabled?: SortOrder
    autoProvision?: SortOrder
    domain?: SortOrderInput | SortOrder
    enforceSso?: SortOrder
    metadataJson?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    platformTenant?: PlatformTenantOrderByWithRelationInput
  }

  export type PlatformSsoConfigWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    platformTenantId?: string
    AND?: PlatformSsoConfigWhereInput | PlatformSsoConfigWhereInput[]
    OR?: PlatformSsoConfigWhereInput[]
    NOT?: PlatformSsoConfigWhereInput | PlatformSsoConfigWhereInput[]
    provider?: StringFilter<"PlatformSsoConfig"> | string
    enabled?: BoolFilter<"PlatformSsoConfig"> | boolean
    autoProvision?: BoolFilter<"PlatformSsoConfig"> | boolean
    domain?: StringNullableFilter<"PlatformSsoConfig"> | string | null
    enforceSso?: BoolFilter<"PlatformSsoConfig"> | boolean
    metadataJson?: StringNullableFilter<"PlatformSsoConfig"> | string | null
    createdAt?: DateTimeFilter<"PlatformSsoConfig"> | Date | string
    updatedAt?: DateTimeFilter<"PlatformSsoConfig"> | Date | string
    platformTenant?: XOR<PlatformTenantScalarRelationFilter, PlatformTenantWhereInput>
  }, "id" | "platformTenantId">

  export type PlatformSsoConfigOrderByWithAggregationInput = {
    id?: SortOrder
    platformTenantId?: SortOrder
    provider?: SortOrder
    enabled?: SortOrder
    autoProvision?: SortOrder
    domain?: SortOrderInput | SortOrder
    enforceSso?: SortOrder
    metadataJson?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    _count?: PlatformSsoConfigCountOrderByAggregateInput
    _max?: PlatformSsoConfigMaxOrderByAggregateInput
    _min?: PlatformSsoConfigMinOrderByAggregateInput
  }

  export type PlatformSsoConfigScalarWhereWithAggregatesInput = {
    AND?: PlatformSsoConfigScalarWhereWithAggregatesInput | PlatformSsoConfigScalarWhereWithAggregatesInput[]
    OR?: PlatformSsoConfigScalarWhereWithAggregatesInput[]
    NOT?: PlatformSsoConfigScalarWhereWithAggregatesInput | PlatformSsoConfigScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"PlatformSsoConfig"> | string
    platformTenantId?: StringWithAggregatesFilter<"PlatformSsoConfig"> | string
    provider?: StringWithAggregatesFilter<"PlatformSsoConfig"> | string
    enabled?: BoolWithAggregatesFilter<"PlatformSsoConfig"> | boolean
    autoProvision?: BoolWithAggregatesFilter<"PlatformSsoConfig"> | boolean
    domain?: StringNullableWithAggregatesFilter<"PlatformSsoConfig"> | string | null
    enforceSso?: BoolWithAggregatesFilter<"PlatformSsoConfig"> | boolean
    metadataJson?: StringNullableWithAggregatesFilter<"PlatformSsoConfig"> | string | null
    createdAt?: DateTimeWithAggregatesFilter<"PlatformSsoConfig"> | Date | string
    updatedAt?: DateTimeWithAggregatesFilter<"PlatformSsoConfig"> | Date | string
  }

  export type PlatformDataResidencyWhereInput = {
    AND?: PlatformDataResidencyWhereInput | PlatformDataResidencyWhereInput[]
    OR?: PlatformDataResidencyWhereInput[]
    NOT?: PlatformDataResidencyWhereInput | PlatformDataResidencyWhereInput[]
    id?: StringFilter<"PlatformDataResidency"> | string
    platformTenantId?: StringFilter<"PlatformDataResidency"> | string
    primaryRegion?: StringFilter<"PlatformDataResidency"> | string
    backupRegion?: StringNullableFilter<"PlatformDataResidency"> | string | null
    complianceJson?: StringNullableFilter<"PlatformDataResidency"> | string | null
    createdAt?: DateTimeFilter<"PlatformDataResidency"> | Date | string
    updatedAt?: DateTimeFilter<"PlatformDataResidency"> | Date | string
    platformTenant?: XOR<PlatformTenantScalarRelationFilter, PlatformTenantWhereInput>
  }

  export type PlatformDataResidencyOrderByWithRelationInput = {
    id?: SortOrder
    platformTenantId?: SortOrder
    primaryRegion?: SortOrder
    backupRegion?: SortOrderInput | SortOrder
    complianceJson?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    platformTenant?: PlatformTenantOrderByWithRelationInput
  }

  export type PlatformDataResidencyWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    platformTenantId?: string
    AND?: PlatformDataResidencyWhereInput | PlatformDataResidencyWhereInput[]
    OR?: PlatformDataResidencyWhereInput[]
    NOT?: PlatformDataResidencyWhereInput | PlatformDataResidencyWhereInput[]
    primaryRegion?: StringFilter<"PlatformDataResidency"> | string
    backupRegion?: StringNullableFilter<"PlatformDataResidency"> | string | null
    complianceJson?: StringNullableFilter<"PlatformDataResidency"> | string | null
    createdAt?: DateTimeFilter<"PlatformDataResidency"> | Date | string
    updatedAt?: DateTimeFilter<"PlatformDataResidency"> | Date | string
    platformTenant?: XOR<PlatformTenantScalarRelationFilter, PlatformTenantWhereInput>
  }, "id" | "platformTenantId">

  export type PlatformDataResidencyOrderByWithAggregationInput = {
    id?: SortOrder
    platformTenantId?: SortOrder
    primaryRegion?: SortOrder
    backupRegion?: SortOrderInput | SortOrder
    complianceJson?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    _count?: PlatformDataResidencyCountOrderByAggregateInput
    _max?: PlatformDataResidencyMaxOrderByAggregateInput
    _min?: PlatformDataResidencyMinOrderByAggregateInput
  }

  export type PlatformDataResidencyScalarWhereWithAggregatesInput = {
    AND?: PlatformDataResidencyScalarWhereWithAggregatesInput | PlatformDataResidencyScalarWhereWithAggregatesInput[]
    OR?: PlatformDataResidencyScalarWhereWithAggregatesInput[]
    NOT?: PlatformDataResidencyScalarWhereWithAggregatesInput | PlatformDataResidencyScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"PlatformDataResidency"> | string
    platformTenantId?: StringWithAggregatesFilter<"PlatformDataResidency"> | string
    primaryRegion?: StringWithAggregatesFilter<"PlatformDataResidency"> | string
    backupRegion?: StringNullableWithAggregatesFilter<"PlatformDataResidency"> | string | null
    complianceJson?: StringNullableWithAggregatesFilter<"PlatformDataResidency"> | string | null
    createdAt?: DateTimeWithAggregatesFilter<"PlatformDataResidency"> | Date | string
    updatedAt?: DateTimeWithAggregatesFilter<"PlatformDataResidency"> | Date | string
  }

  export type PlatformUserWhereInput = {
    AND?: PlatformUserWhereInput | PlatformUserWhereInput[]
    OR?: PlatformUserWhereInput[]
    NOT?: PlatformUserWhereInput | PlatformUserWhereInput[]
    id?: StringFilter<"PlatformUser"> | string
    email?: StringFilter<"PlatformUser"> | string
    passwordHash?: StringFilter<"PlatformUser"> | string
    name?: StringFilter<"PlatformUser"> | string
    platformTenantId?: StringNullableFilter<"PlatformUser"> | string | null
    atsUserId?: StringNullableFilter<"PlatformUser"> | string | null
    hrmsAuthUserId?: StringNullableFilter<"PlatformUser"> | string | null
    role?: StringFilter<"PlatformUser"> | string
    isActive?: BoolFilter<"PlatformUser"> | boolean
    mustChangePassword?: BoolFilter<"PlatformUser"> | boolean
    inviteToken?: StringNullableFilter<"PlatformUser"> | string | null
    inviteTokenExpiry?: DateTimeNullableFilter<"PlatformUser"> | Date | string | null
    tokenVersion?: IntFilter<"PlatformUser"> | number
    lastLoginAt?: DateTimeNullableFilter<"PlatformUser"> | Date | string | null
    createdAt?: DateTimeFilter<"PlatformUser"> | Date | string
    updatedAt?: DateTimeFilter<"PlatformUser"> | Date | string
    platformTenant?: XOR<PlatformTenantNullableScalarRelationFilter, PlatformTenantWhereInput> | null
    sessions?: PlatformUserSessionListRelationFilter
  }

  export type PlatformUserOrderByWithRelationInput = {
    id?: SortOrder
    email?: SortOrder
    passwordHash?: SortOrder
    name?: SortOrder
    platformTenantId?: SortOrderInput | SortOrder
    atsUserId?: SortOrderInput | SortOrder
    hrmsAuthUserId?: SortOrderInput | SortOrder
    role?: SortOrder
    isActive?: SortOrder
    mustChangePassword?: SortOrder
    inviteToken?: SortOrderInput | SortOrder
    inviteTokenExpiry?: SortOrderInput | SortOrder
    tokenVersion?: SortOrder
    lastLoginAt?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    platformTenant?: PlatformTenantOrderByWithRelationInput
    sessions?: PlatformUserSessionOrderByRelationAggregateInput
  }

  export type PlatformUserWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    email?: string
    atsUserId?: string
    hrmsAuthUserId?: string
    inviteToken?: string
    AND?: PlatformUserWhereInput | PlatformUserWhereInput[]
    OR?: PlatformUserWhereInput[]
    NOT?: PlatformUserWhereInput | PlatformUserWhereInput[]
    passwordHash?: StringFilter<"PlatformUser"> | string
    name?: StringFilter<"PlatformUser"> | string
    platformTenantId?: StringNullableFilter<"PlatformUser"> | string | null
    role?: StringFilter<"PlatformUser"> | string
    isActive?: BoolFilter<"PlatformUser"> | boolean
    mustChangePassword?: BoolFilter<"PlatformUser"> | boolean
    inviteTokenExpiry?: DateTimeNullableFilter<"PlatformUser"> | Date | string | null
    tokenVersion?: IntFilter<"PlatformUser"> | number
    lastLoginAt?: DateTimeNullableFilter<"PlatformUser"> | Date | string | null
    createdAt?: DateTimeFilter<"PlatformUser"> | Date | string
    updatedAt?: DateTimeFilter<"PlatformUser"> | Date | string
    platformTenant?: XOR<PlatformTenantNullableScalarRelationFilter, PlatformTenantWhereInput> | null
    sessions?: PlatformUserSessionListRelationFilter
  }, "id" | "email" | "atsUserId" | "hrmsAuthUserId" | "inviteToken">

  export type PlatformUserOrderByWithAggregationInput = {
    id?: SortOrder
    email?: SortOrder
    passwordHash?: SortOrder
    name?: SortOrder
    platformTenantId?: SortOrderInput | SortOrder
    atsUserId?: SortOrderInput | SortOrder
    hrmsAuthUserId?: SortOrderInput | SortOrder
    role?: SortOrder
    isActive?: SortOrder
    mustChangePassword?: SortOrder
    inviteToken?: SortOrderInput | SortOrder
    inviteTokenExpiry?: SortOrderInput | SortOrder
    tokenVersion?: SortOrder
    lastLoginAt?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    _count?: PlatformUserCountOrderByAggregateInput
    _avg?: PlatformUserAvgOrderByAggregateInput
    _max?: PlatformUserMaxOrderByAggregateInput
    _min?: PlatformUserMinOrderByAggregateInput
    _sum?: PlatformUserSumOrderByAggregateInput
  }

  export type PlatformUserScalarWhereWithAggregatesInput = {
    AND?: PlatformUserScalarWhereWithAggregatesInput | PlatformUserScalarWhereWithAggregatesInput[]
    OR?: PlatformUserScalarWhereWithAggregatesInput[]
    NOT?: PlatformUserScalarWhereWithAggregatesInput | PlatformUserScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"PlatformUser"> | string
    email?: StringWithAggregatesFilter<"PlatformUser"> | string
    passwordHash?: StringWithAggregatesFilter<"PlatformUser"> | string
    name?: StringWithAggregatesFilter<"PlatformUser"> | string
    platformTenantId?: StringNullableWithAggregatesFilter<"PlatformUser"> | string | null
    atsUserId?: StringNullableWithAggregatesFilter<"PlatformUser"> | string | null
    hrmsAuthUserId?: StringNullableWithAggregatesFilter<"PlatformUser"> | string | null
    role?: StringWithAggregatesFilter<"PlatformUser"> | string
    isActive?: BoolWithAggregatesFilter<"PlatformUser"> | boolean
    mustChangePassword?: BoolWithAggregatesFilter<"PlatformUser"> | boolean
    inviteToken?: StringNullableWithAggregatesFilter<"PlatformUser"> | string | null
    inviteTokenExpiry?: DateTimeNullableWithAggregatesFilter<"PlatformUser"> | Date | string | null
    tokenVersion?: IntWithAggregatesFilter<"PlatformUser"> | number
    lastLoginAt?: DateTimeNullableWithAggregatesFilter<"PlatformUser"> | Date | string | null
    createdAt?: DateTimeWithAggregatesFilter<"PlatformUser"> | Date | string
    updatedAt?: DateTimeWithAggregatesFilter<"PlatformUser"> | Date | string
  }

  export type PlatformUserSessionWhereInput = {
    AND?: PlatformUserSessionWhereInput | PlatformUserSessionWhereInput[]
    OR?: PlatformUserSessionWhereInput[]
    NOT?: PlatformUserSessionWhereInput | PlatformUserSessionWhereInput[]
    id?: StringFilter<"PlatformUserSession"> | string
    userId?: StringFilter<"PlatformUserSession"> | string
    ipAddress?: StringNullableFilter<"PlatformUserSession"> | string | null
    userAgent?: StringNullableFilter<"PlatformUserSession"> | string | null
    createdAt?: DateTimeFilter<"PlatformUserSession"> | Date | string
    lastSeenAt?: DateTimeFilter<"PlatformUserSession"> | Date | string
    expiresAt?: DateTimeFilter<"PlatformUserSession"> | Date | string
    revokedAt?: DateTimeNullableFilter<"PlatformUserSession"> | Date | string | null
    user?: XOR<PlatformUserScalarRelationFilter, PlatformUserWhereInput>
  }

  export type PlatformUserSessionOrderByWithRelationInput = {
    id?: SortOrder
    userId?: SortOrder
    ipAddress?: SortOrderInput | SortOrder
    userAgent?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    lastSeenAt?: SortOrder
    expiresAt?: SortOrder
    revokedAt?: SortOrderInput | SortOrder
    user?: PlatformUserOrderByWithRelationInput
  }

  export type PlatformUserSessionWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    AND?: PlatformUserSessionWhereInput | PlatformUserSessionWhereInput[]
    OR?: PlatformUserSessionWhereInput[]
    NOT?: PlatformUserSessionWhereInput | PlatformUserSessionWhereInput[]
    userId?: StringFilter<"PlatformUserSession"> | string
    ipAddress?: StringNullableFilter<"PlatformUserSession"> | string | null
    userAgent?: StringNullableFilter<"PlatformUserSession"> | string | null
    createdAt?: DateTimeFilter<"PlatformUserSession"> | Date | string
    lastSeenAt?: DateTimeFilter<"PlatformUserSession"> | Date | string
    expiresAt?: DateTimeFilter<"PlatformUserSession"> | Date | string
    revokedAt?: DateTimeNullableFilter<"PlatformUserSession"> | Date | string | null
    user?: XOR<PlatformUserScalarRelationFilter, PlatformUserWhereInput>
  }, "id">

  export type PlatformUserSessionOrderByWithAggregationInput = {
    id?: SortOrder
    userId?: SortOrder
    ipAddress?: SortOrderInput | SortOrder
    userAgent?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    lastSeenAt?: SortOrder
    expiresAt?: SortOrder
    revokedAt?: SortOrderInput | SortOrder
    _count?: PlatformUserSessionCountOrderByAggregateInput
    _max?: PlatformUserSessionMaxOrderByAggregateInput
    _min?: PlatformUserSessionMinOrderByAggregateInput
  }

  export type PlatformUserSessionScalarWhereWithAggregatesInput = {
    AND?: PlatformUserSessionScalarWhereWithAggregatesInput | PlatformUserSessionScalarWhereWithAggregatesInput[]
    OR?: PlatformUserSessionScalarWhereWithAggregatesInput[]
    NOT?: PlatformUserSessionScalarWhereWithAggregatesInput | PlatformUserSessionScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"PlatformUserSession"> | string
    userId?: StringWithAggregatesFilter<"PlatformUserSession"> | string
    ipAddress?: StringNullableWithAggregatesFilter<"PlatformUserSession"> | string | null
    userAgent?: StringNullableWithAggregatesFilter<"PlatformUserSession"> | string | null
    createdAt?: DateTimeWithAggregatesFilter<"PlatformUserSession"> | Date | string
    lastSeenAt?: DateTimeWithAggregatesFilter<"PlatformUserSession"> | Date | string
    expiresAt?: DateTimeWithAggregatesFilter<"PlatformUserSession"> | Date | string
    revokedAt?: DateTimeNullableWithAggregatesFilter<"PlatformUserSession"> | Date | string | null
  }

  export type PlatformIpAllowlistWhereInput = {
    AND?: PlatformIpAllowlistWhereInput | PlatformIpAllowlistWhereInput[]
    OR?: PlatformIpAllowlistWhereInput[]
    NOT?: PlatformIpAllowlistWhereInput | PlatformIpAllowlistWhereInput[]
    id?: StringFilter<"PlatformIpAllowlist"> | string
    platformTenantId?: StringFilter<"PlatformIpAllowlist"> | string
    cidr?: StringFilter<"PlatformIpAllowlist"> | string
    label?: StringNullableFilter<"PlatformIpAllowlist"> | string | null
    createdBy?: StringNullableFilter<"PlatformIpAllowlist"> | string | null
    createdAt?: DateTimeFilter<"PlatformIpAllowlist"> | Date | string
    platformTenant?: XOR<PlatformTenantScalarRelationFilter, PlatformTenantWhereInput>
  }

  export type PlatformIpAllowlistOrderByWithRelationInput = {
    id?: SortOrder
    platformTenantId?: SortOrder
    cidr?: SortOrder
    label?: SortOrderInput | SortOrder
    createdBy?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    platformTenant?: PlatformTenantOrderByWithRelationInput
  }

  export type PlatformIpAllowlistWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    platformTenantId_cidr?: PlatformIpAllowlistPlatformTenantIdCidrCompoundUniqueInput
    AND?: PlatformIpAllowlistWhereInput | PlatformIpAllowlistWhereInput[]
    OR?: PlatformIpAllowlistWhereInput[]
    NOT?: PlatformIpAllowlistWhereInput | PlatformIpAllowlistWhereInput[]
    platformTenantId?: StringFilter<"PlatformIpAllowlist"> | string
    cidr?: StringFilter<"PlatformIpAllowlist"> | string
    label?: StringNullableFilter<"PlatformIpAllowlist"> | string | null
    createdBy?: StringNullableFilter<"PlatformIpAllowlist"> | string | null
    createdAt?: DateTimeFilter<"PlatformIpAllowlist"> | Date | string
    platformTenant?: XOR<PlatformTenantScalarRelationFilter, PlatformTenantWhereInput>
  }, "id" | "platformTenantId_cidr">

  export type PlatformIpAllowlistOrderByWithAggregationInput = {
    id?: SortOrder
    platformTenantId?: SortOrder
    cidr?: SortOrder
    label?: SortOrderInput | SortOrder
    createdBy?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    _count?: PlatformIpAllowlistCountOrderByAggregateInput
    _max?: PlatformIpAllowlistMaxOrderByAggregateInput
    _min?: PlatformIpAllowlistMinOrderByAggregateInput
  }

  export type PlatformIpAllowlistScalarWhereWithAggregatesInput = {
    AND?: PlatformIpAllowlistScalarWhereWithAggregatesInput | PlatformIpAllowlistScalarWhereWithAggregatesInput[]
    OR?: PlatformIpAllowlistScalarWhereWithAggregatesInput[]
    NOT?: PlatformIpAllowlistScalarWhereWithAggregatesInput | PlatformIpAllowlistScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"PlatformIpAllowlist"> | string
    platformTenantId?: StringWithAggregatesFilter<"PlatformIpAllowlist"> | string
    cidr?: StringWithAggregatesFilter<"PlatformIpAllowlist"> | string
    label?: StringNullableWithAggregatesFilter<"PlatformIpAllowlist"> | string | null
    createdBy?: StringNullableWithAggregatesFilter<"PlatformIpAllowlist"> | string | null
    createdAt?: DateTimeWithAggregatesFilter<"PlatformIpAllowlist"> | Date | string
  }

  export type PlatformAuditLogWhereInput = {
    AND?: PlatformAuditLogWhereInput | PlatformAuditLogWhereInput[]
    OR?: PlatformAuditLogWhereInput[]
    NOT?: PlatformAuditLogWhereInput | PlatformAuditLogWhereInput[]
    id?: StringFilter<"PlatformAuditLog"> | string
    action?: StringFilter<"PlatformAuditLog"> | string
    app?: StringFilter<"PlatformAuditLog"> | string
    performedBy?: StringFilter<"PlatformAuditLog"> | string
    performedByEmail?: StringNullableFilter<"PlatformAuditLog"> | string | null
    targetTenantId?: StringNullableFilter<"PlatformAuditLog"> | string | null
    targetTenantName?: StringNullableFilter<"PlatformAuditLog"> | string | null
    metadata?: StringNullableFilter<"PlatformAuditLog"> | string | null
    createdAt?: DateTimeFilter<"PlatformAuditLog"> | Date | string
  }

  export type PlatformAuditLogOrderByWithRelationInput = {
    id?: SortOrder
    action?: SortOrder
    app?: SortOrder
    performedBy?: SortOrder
    performedByEmail?: SortOrderInput | SortOrder
    targetTenantId?: SortOrderInput | SortOrder
    targetTenantName?: SortOrderInput | SortOrder
    metadata?: SortOrderInput | SortOrder
    createdAt?: SortOrder
  }

  export type PlatformAuditLogWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    AND?: PlatformAuditLogWhereInput | PlatformAuditLogWhereInput[]
    OR?: PlatformAuditLogWhereInput[]
    NOT?: PlatformAuditLogWhereInput | PlatformAuditLogWhereInput[]
    action?: StringFilter<"PlatformAuditLog"> | string
    app?: StringFilter<"PlatformAuditLog"> | string
    performedBy?: StringFilter<"PlatformAuditLog"> | string
    performedByEmail?: StringNullableFilter<"PlatformAuditLog"> | string | null
    targetTenantId?: StringNullableFilter<"PlatformAuditLog"> | string | null
    targetTenantName?: StringNullableFilter<"PlatformAuditLog"> | string | null
    metadata?: StringNullableFilter<"PlatformAuditLog"> | string | null
    createdAt?: DateTimeFilter<"PlatformAuditLog"> | Date | string
  }, "id">

  export type PlatformAuditLogOrderByWithAggregationInput = {
    id?: SortOrder
    action?: SortOrder
    app?: SortOrder
    performedBy?: SortOrder
    performedByEmail?: SortOrderInput | SortOrder
    targetTenantId?: SortOrderInput | SortOrder
    targetTenantName?: SortOrderInput | SortOrder
    metadata?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    _count?: PlatformAuditLogCountOrderByAggregateInput
    _max?: PlatformAuditLogMaxOrderByAggregateInput
    _min?: PlatformAuditLogMinOrderByAggregateInput
  }

  export type PlatformAuditLogScalarWhereWithAggregatesInput = {
    AND?: PlatformAuditLogScalarWhereWithAggregatesInput | PlatformAuditLogScalarWhereWithAggregatesInput[]
    OR?: PlatformAuditLogScalarWhereWithAggregatesInput[]
    NOT?: PlatformAuditLogScalarWhereWithAggregatesInput | PlatformAuditLogScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"PlatformAuditLog"> | string
    action?: StringWithAggregatesFilter<"PlatformAuditLog"> | string
    app?: StringWithAggregatesFilter<"PlatformAuditLog"> | string
    performedBy?: StringWithAggregatesFilter<"PlatformAuditLog"> | string
    performedByEmail?: StringNullableWithAggregatesFilter<"PlatformAuditLog"> | string | null
    targetTenantId?: StringNullableWithAggregatesFilter<"PlatformAuditLog"> | string | null
    targetTenantName?: StringNullableWithAggregatesFilter<"PlatformAuditLog"> | string | null
    metadata?: StringNullableWithAggregatesFilter<"PlatformAuditLog"> | string | null
    createdAt?: DateTimeWithAggregatesFilter<"PlatformAuditLog"> | Date | string
  }

  export type VendorLicenseWhereInput = {
    AND?: VendorLicenseWhereInput | VendorLicenseWhereInput[]
    OR?: VendorLicenseWhereInput[]
    NOT?: VendorLicenseWhereInput | VendorLicenseWhereInput[]
    id?: StringFilter<"VendorLicense"> | string
    keyHash?: StringFilter<"VendorLicense"> | string
    keyPrefix?: StringFilter<"VendorLicense"> | string
    label?: StringFilter<"VendorLicense"> | string
    clientName?: StringNullableFilter<"VendorLicense"> | string | null
    clientEmail?: StringNullableFilter<"VendorLicense"> | string | null
    status?: StringFilter<"VendorLicense"> | string
    maxInstalls?: IntFilter<"VendorLicense"> | number
    notes?: StringNullableFilter<"VendorLicense"> | string | null
    createdAt?: DateTimeFilter<"VendorLicense"> | Date | string
    revokedAt?: DateTimeNullableFilter<"VendorLicense"> | Date | string | null
    installs?: VendorInstallListRelationFilter
  }

  export type VendorLicenseOrderByWithRelationInput = {
    id?: SortOrder
    keyHash?: SortOrder
    keyPrefix?: SortOrder
    label?: SortOrder
    clientName?: SortOrderInput | SortOrder
    clientEmail?: SortOrderInput | SortOrder
    status?: SortOrder
    maxInstalls?: SortOrder
    notes?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    revokedAt?: SortOrderInput | SortOrder
    installs?: VendorInstallOrderByRelationAggregateInput
  }

  export type VendorLicenseWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    keyHash?: string
    AND?: VendorLicenseWhereInput | VendorLicenseWhereInput[]
    OR?: VendorLicenseWhereInput[]
    NOT?: VendorLicenseWhereInput | VendorLicenseWhereInput[]
    keyPrefix?: StringFilter<"VendorLicense"> | string
    label?: StringFilter<"VendorLicense"> | string
    clientName?: StringNullableFilter<"VendorLicense"> | string | null
    clientEmail?: StringNullableFilter<"VendorLicense"> | string | null
    status?: StringFilter<"VendorLicense"> | string
    maxInstalls?: IntFilter<"VendorLicense"> | number
    notes?: StringNullableFilter<"VendorLicense"> | string | null
    createdAt?: DateTimeFilter<"VendorLicense"> | Date | string
    revokedAt?: DateTimeNullableFilter<"VendorLicense"> | Date | string | null
    installs?: VendorInstallListRelationFilter
  }, "id" | "keyHash">

  export type VendorLicenseOrderByWithAggregationInput = {
    id?: SortOrder
    keyHash?: SortOrder
    keyPrefix?: SortOrder
    label?: SortOrder
    clientName?: SortOrderInput | SortOrder
    clientEmail?: SortOrderInput | SortOrder
    status?: SortOrder
    maxInstalls?: SortOrder
    notes?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    revokedAt?: SortOrderInput | SortOrder
    _count?: VendorLicenseCountOrderByAggregateInput
    _avg?: VendorLicenseAvgOrderByAggregateInput
    _max?: VendorLicenseMaxOrderByAggregateInput
    _min?: VendorLicenseMinOrderByAggregateInput
    _sum?: VendorLicenseSumOrderByAggregateInput
  }

  export type VendorLicenseScalarWhereWithAggregatesInput = {
    AND?: VendorLicenseScalarWhereWithAggregatesInput | VendorLicenseScalarWhereWithAggregatesInput[]
    OR?: VendorLicenseScalarWhereWithAggregatesInput[]
    NOT?: VendorLicenseScalarWhereWithAggregatesInput | VendorLicenseScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"VendorLicense"> | string
    keyHash?: StringWithAggregatesFilter<"VendorLicense"> | string
    keyPrefix?: StringWithAggregatesFilter<"VendorLicense"> | string
    label?: StringWithAggregatesFilter<"VendorLicense"> | string
    clientName?: StringNullableWithAggregatesFilter<"VendorLicense"> | string | null
    clientEmail?: StringNullableWithAggregatesFilter<"VendorLicense"> | string | null
    status?: StringWithAggregatesFilter<"VendorLicense"> | string
    maxInstalls?: IntWithAggregatesFilter<"VendorLicense"> | number
    notes?: StringNullableWithAggregatesFilter<"VendorLicense"> | string | null
    createdAt?: DateTimeWithAggregatesFilter<"VendorLicense"> | Date | string
    revokedAt?: DateTimeNullableWithAggregatesFilter<"VendorLicense"> | Date | string | null
  }

  export type VendorInstallWhereInput = {
    AND?: VendorInstallWhereInput | VendorInstallWhereInput[]
    OR?: VendorInstallWhereInput[]
    NOT?: VendorInstallWhereInput | VendorInstallWhereInput[]
    id?: StringFilter<"VendorInstall"> | string
    licenseId?: StringFilter<"VendorInstall"> | string
    installId?: StringFilter<"VendorInstall"> | string
    domain?: StringFilter<"VendorInstall"> | string
    operatorEmail?: StringNullableFilter<"VendorInstall"> | string | null
    appVersion?: StringNullableFilter<"VendorInstall"> | string | null
    tenantCount?: IntFilter<"VendorInstall"> | number
    lastSeenAt?: DateTimeFilter<"VendorInstall"> | Date | string
    createdAt?: DateTimeFilter<"VendorInstall"> | Date | string
    license?: XOR<VendorLicenseScalarRelationFilter, VendorLicenseWhereInput>
  }

  export type VendorInstallOrderByWithRelationInput = {
    id?: SortOrder
    licenseId?: SortOrder
    installId?: SortOrder
    domain?: SortOrder
    operatorEmail?: SortOrderInput | SortOrder
    appVersion?: SortOrderInput | SortOrder
    tenantCount?: SortOrder
    lastSeenAt?: SortOrder
    createdAt?: SortOrder
    license?: VendorLicenseOrderByWithRelationInput
  }

  export type VendorInstallWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    licenseId_installId?: VendorInstallLicenseIdInstallIdCompoundUniqueInput
    AND?: VendorInstallWhereInput | VendorInstallWhereInput[]
    OR?: VendorInstallWhereInput[]
    NOT?: VendorInstallWhereInput | VendorInstallWhereInput[]
    licenseId?: StringFilter<"VendorInstall"> | string
    installId?: StringFilter<"VendorInstall"> | string
    domain?: StringFilter<"VendorInstall"> | string
    operatorEmail?: StringNullableFilter<"VendorInstall"> | string | null
    appVersion?: StringNullableFilter<"VendorInstall"> | string | null
    tenantCount?: IntFilter<"VendorInstall"> | number
    lastSeenAt?: DateTimeFilter<"VendorInstall"> | Date | string
    createdAt?: DateTimeFilter<"VendorInstall"> | Date | string
    license?: XOR<VendorLicenseScalarRelationFilter, VendorLicenseWhereInput>
  }, "id" | "licenseId_installId">

  export type VendorInstallOrderByWithAggregationInput = {
    id?: SortOrder
    licenseId?: SortOrder
    installId?: SortOrder
    domain?: SortOrder
    operatorEmail?: SortOrderInput | SortOrder
    appVersion?: SortOrderInput | SortOrder
    tenantCount?: SortOrder
    lastSeenAt?: SortOrder
    createdAt?: SortOrder
    _count?: VendorInstallCountOrderByAggregateInput
    _avg?: VendorInstallAvgOrderByAggregateInput
    _max?: VendorInstallMaxOrderByAggregateInput
    _min?: VendorInstallMinOrderByAggregateInput
    _sum?: VendorInstallSumOrderByAggregateInput
  }

  export type VendorInstallScalarWhereWithAggregatesInput = {
    AND?: VendorInstallScalarWhereWithAggregatesInput | VendorInstallScalarWhereWithAggregatesInput[]
    OR?: VendorInstallScalarWhereWithAggregatesInput[]
    NOT?: VendorInstallScalarWhereWithAggregatesInput | VendorInstallScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"VendorInstall"> | string
    licenseId?: StringWithAggregatesFilter<"VendorInstall"> | string
    installId?: StringWithAggregatesFilter<"VendorInstall"> | string
    domain?: StringWithAggregatesFilter<"VendorInstall"> | string
    operatorEmail?: StringNullableWithAggregatesFilter<"VendorInstall"> | string | null
    appVersion?: StringNullableWithAggregatesFilter<"VendorInstall"> | string | null
    tenantCount?: IntWithAggregatesFilter<"VendorInstall"> | number
    lastSeenAt?: DateTimeWithAggregatesFilter<"VendorInstall"> | Date | string
    createdAt?: DateTimeWithAggregatesFilter<"VendorInstall"> | Date | string
  }

  export type BlogPostCreateInput = {
    id?: string
    slug: string
    title: string
    excerpt: string
    content: string
    coverGradient?: string
    category?: string
    readTime?: string
    featured?: boolean
    published?: boolean
    publishedAt?: Date | string | null
    titleMk?: string | null
    excerptMk?: string | null
    contentMk?: string | null
    categoryMk?: string | null
    readTimeMk?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type BlogPostUncheckedCreateInput = {
    id?: string
    slug: string
    title: string
    excerpt: string
    content: string
    coverGradient?: string
    category?: string
    readTime?: string
    featured?: boolean
    published?: boolean
    publishedAt?: Date | string | null
    titleMk?: string | null
    excerptMk?: string | null
    contentMk?: string | null
    categoryMk?: string | null
    readTimeMk?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type BlogPostUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    excerpt?: StringFieldUpdateOperationsInput | string
    content?: StringFieldUpdateOperationsInput | string
    coverGradient?: StringFieldUpdateOperationsInput | string
    category?: StringFieldUpdateOperationsInput | string
    readTime?: StringFieldUpdateOperationsInput | string
    featured?: BoolFieldUpdateOperationsInput | boolean
    published?: BoolFieldUpdateOperationsInput | boolean
    publishedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    titleMk?: NullableStringFieldUpdateOperationsInput | string | null
    excerptMk?: NullableStringFieldUpdateOperationsInput | string | null
    contentMk?: NullableStringFieldUpdateOperationsInput | string | null
    categoryMk?: NullableStringFieldUpdateOperationsInput | string | null
    readTimeMk?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type BlogPostUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    excerpt?: StringFieldUpdateOperationsInput | string
    content?: StringFieldUpdateOperationsInput | string
    coverGradient?: StringFieldUpdateOperationsInput | string
    category?: StringFieldUpdateOperationsInput | string
    readTime?: StringFieldUpdateOperationsInput | string
    featured?: BoolFieldUpdateOperationsInput | boolean
    published?: BoolFieldUpdateOperationsInput | boolean
    publishedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    titleMk?: NullableStringFieldUpdateOperationsInput | string | null
    excerptMk?: NullableStringFieldUpdateOperationsInput | string | null
    contentMk?: NullableStringFieldUpdateOperationsInput | string | null
    categoryMk?: NullableStringFieldUpdateOperationsInput | string | null
    readTimeMk?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type BlogPostCreateManyInput = {
    id?: string
    slug: string
    title: string
    excerpt: string
    content: string
    coverGradient?: string
    category?: string
    readTime?: string
    featured?: boolean
    published?: boolean
    publishedAt?: Date | string | null
    titleMk?: string | null
    excerptMk?: string | null
    contentMk?: string | null
    categoryMk?: string | null
    readTimeMk?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type BlogPostUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    excerpt?: StringFieldUpdateOperationsInput | string
    content?: StringFieldUpdateOperationsInput | string
    coverGradient?: StringFieldUpdateOperationsInput | string
    category?: StringFieldUpdateOperationsInput | string
    readTime?: StringFieldUpdateOperationsInput | string
    featured?: BoolFieldUpdateOperationsInput | boolean
    published?: BoolFieldUpdateOperationsInput | boolean
    publishedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    titleMk?: NullableStringFieldUpdateOperationsInput | string | null
    excerptMk?: NullableStringFieldUpdateOperationsInput | string | null
    contentMk?: NullableStringFieldUpdateOperationsInput | string | null
    categoryMk?: NullableStringFieldUpdateOperationsInput | string | null
    readTimeMk?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type BlogPostUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    excerpt?: StringFieldUpdateOperationsInput | string
    content?: StringFieldUpdateOperationsInput | string
    coverGradient?: StringFieldUpdateOperationsInput | string
    category?: StringFieldUpdateOperationsInput | string
    readTime?: StringFieldUpdateOperationsInput | string
    featured?: BoolFieldUpdateOperationsInput | boolean
    published?: BoolFieldUpdateOperationsInput | boolean
    publishedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    titleMk?: NullableStringFieldUpdateOperationsInput | string | null
    excerptMk?: NullableStringFieldUpdateOperationsInput | string | null
    contentMk?: NullableStringFieldUpdateOperationsInput | string | null
    categoryMk?: NullableStringFieldUpdateOperationsInput | string | null
    readTimeMk?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type AdminSessionCreateInput = {
    id?: string
    token: string
    expiresAt: Date | string
    createdAt?: Date | string
  }

  export type AdminSessionUncheckedCreateInput = {
    id?: string
    token: string
    expiresAt: Date | string
    createdAt?: Date | string
  }

  export type AdminSessionUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    token?: StringFieldUpdateOperationsInput | string
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type AdminSessionUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    token?: StringFieldUpdateOperationsInput | string
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type AdminSessionCreateManyInput = {
    id?: string
    token: string
    expiresAt: Date | string
    createdAt?: Date | string
  }

  export type AdminSessionUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    token?: StringFieldUpdateOperationsInput | string
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type AdminSessionUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    token?: StringFieldUpdateOperationsInput | string
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PlatformTenantCreateInput = {
    id?: string
    name: string
    slug: string
    atsOrgId?: string | null
    hrmsCompanyId?: string | null
    ownerUserId?: string | null
    isSuspended?: boolean
    suspendedAt?: Date | string | null
    atsPlan?: string
    hrmsPlan?: string
    createdAt?: Date | string
    updatedAt?: Date | string
    users?: PlatformUserCreateNestedManyWithoutPlatformTenantInput
    integrations?: PlatformIntegrationConnectionCreateNestedManyWithoutPlatformTenantInput
    ssoConfig?: PlatformSsoConfigCreateNestedOneWithoutPlatformTenantInput
    dataResidency?: PlatformDataResidencyCreateNestedOneWithoutPlatformTenantInput
    ipAllowlist?: PlatformIpAllowlistCreateNestedManyWithoutPlatformTenantInput
  }

  export type PlatformTenantUncheckedCreateInput = {
    id?: string
    name: string
    slug: string
    atsOrgId?: string | null
    hrmsCompanyId?: string | null
    ownerUserId?: string | null
    isSuspended?: boolean
    suspendedAt?: Date | string | null
    atsPlan?: string
    hrmsPlan?: string
    createdAt?: Date | string
    updatedAt?: Date | string
    users?: PlatformUserUncheckedCreateNestedManyWithoutPlatformTenantInput
    integrations?: PlatformIntegrationConnectionUncheckedCreateNestedManyWithoutPlatformTenantInput
    ssoConfig?: PlatformSsoConfigUncheckedCreateNestedOneWithoutPlatformTenantInput
    dataResidency?: PlatformDataResidencyUncheckedCreateNestedOneWithoutPlatformTenantInput
    ipAllowlist?: PlatformIpAllowlistUncheckedCreateNestedManyWithoutPlatformTenantInput
  }

  export type PlatformTenantUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    atsOrgId?: NullableStringFieldUpdateOperationsInput | string | null
    hrmsCompanyId?: NullableStringFieldUpdateOperationsInput | string | null
    ownerUserId?: NullableStringFieldUpdateOperationsInput | string | null
    isSuspended?: BoolFieldUpdateOperationsInput | boolean
    suspendedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    atsPlan?: StringFieldUpdateOperationsInput | string
    hrmsPlan?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    users?: PlatformUserUpdateManyWithoutPlatformTenantNestedInput
    integrations?: PlatformIntegrationConnectionUpdateManyWithoutPlatformTenantNestedInput
    ssoConfig?: PlatformSsoConfigUpdateOneWithoutPlatformTenantNestedInput
    dataResidency?: PlatformDataResidencyUpdateOneWithoutPlatformTenantNestedInput
    ipAllowlist?: PlatformIpAllowlistUpdateManyWithoutPlatformTenantNestedInput
  }

  export type PlatformTenantUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    atsOrgId?: NullableStringFieldUpdateOperationsInput | string | null
    hrmsCompanyId?: NullableStringFieldUpdateOperationsInput | string | null
    ownerUserId?: NullableStringFieldUpdateOperationsInput | string | null
    isSuspended?: BoolFieldUpdateOperationsInput | boolean
    suspendedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    atsPlan?: StringFieldUpdateOperationsInput | string
    hrmsPlan?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    users?: PlatformUserUncheckedUpdateManyWithoutPlatformTenantNestedInput
    integrations?: PlatformIntegrationConnectionUncheckedUpdateManyWithoutPlatformTenantNestedInput
    ssoConfig?: PlatformSsoConfigUncheckedUpdateOneWithoutPlatformTenantNestedInput
    dataResidency?: PlatformDataResidencyUncheckedUpdateOneWithoutPlatformTenantNestedInput
    ipAllowlist?: PlatformIpAllowlistUncheckedUpdateManyWithoutPlatformTenantNestedInput
  }

  export type PlatformTenantCreateManyInput = {
    id?: string
    name: string
    slug: string
    atsOrgId?: string | null
    hrmsCompanyId?: string | null
    ownerUserId?: string | null
    isSuspended?: boolean
    suspendedAt?: Date | string | null
    atsPlan?: string
    hrmsPlan?: string
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type PlatformTenantUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    atsOrgId?: NullableStringFieldUpdateOperationsInput | string | null
    hrmsCompanyId?: NullableStringFieldUpdateOperationsInput | string | null
    ownerUserId?: NullableStringFieldUpdateOperationsInput | string | null
    isSuspended?: BoolFieldUpdateOperationsInput | boolean
    suspendedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    atsPlan?: StringFieldUpdateOperationsInput | string
    hrmsPlan?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PlatformTenantUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    atsOrgId?: NullableStringFieldUpdateOperationsInput | string | null
    hrmsCompanyId?: NullableStringFieldUpdateOperationsInput | string | null
    ownerUserId?: NullableStringFieldUpdateOperationsInput | string | null
    isSuspended?: BoolFieldUpdateOperationsInput | boolean
    suspendedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    atsPlan?: StringFieldUpdateOperationsInput | string
    hrmsPlan?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PlatformIntegrationConnectionCreateInput = {
    id?: string
    provider: string
    app: string
    status?: string
    enabled?: boolean
    hasToken?: boolean
    externalId?: string | null
    lastSyncedAt?: Date | string | null
    lastError?: string | null
    metadataJson?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    platformTenant: PlatformTenantCreateNestedOneWithoutIntegrationsInput
  }

  export type PlatformIntegrationConnectionUncheckedCreateInput = {
    id?: string
    platformTenantId: string
    provider: string
    app: string
    status?: string
    enabled?: boolean
    hasToken?: boolean
    externalId?: string | null
    lastSyncedAt?: Date | string | null
    lastError?: string | null
    metadataJson?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type PlatformIntegrationConnectionUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    provider?: StringFieldUpdateOperationsInput | string
    app?: StringFieldUpdateOperationsInput | string
    status?: StringFieldUpdateOperationsInput | string
    enabled?: BoolFieldUpdateOperationsInput | boolean
    hasToken?: BoolFieldUpdateOperationsInput | boolean
    externalId?: NullableStringFieldUpdateOperationsInput | string | null
    lastSyncedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    lastError?: NullableStringFieldUpdateOperationsInput | string | null
    metadataJson?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    platformTenant?: PlatformTenantUpdateOneRequiredWithoutIntegrationsNestedInput
  }

  export type PlatformIntegrationConnectionUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    platformTenantId?: StringFieldUpdateOperationsInput | string
    provider?: StringFieldUpdateOperationsInput | string
    app?: StringFieldUpdateOperationsInput | string
    status?: StringFieldUpdateOperationsInput | string
    enabled?: BoolFieldUpdateOperationsInput | boolean
    hasToken?: BoolFieldUpdateOperationsInput | boolean
    externalId?: NullableStringFieldUpdateOperationsInput | string | null
    lastSyncedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    lastError?: NullableStringFieldUpdateOperationsInput | string | null
    metadataJson?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PlatformIntegrationConnectionCreateManyInput = {
    id?: string
    platformTenantId: string
    provider: string
    app: string
    status?: string
    enabled?: boolean
    hasToken?: boolean
    externalId?: string | null
    lastSyncedAt?: Date | string | null
    lastError?: string | null
    metadataJson?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type PlatformIntegrationConnectionUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    provider?: StringFieldUpdateOperationsInput | string
    app?: StringFieldUpdateOperationsInput | string
    status?: StringFieldUpdateOperationsInput | string
    enabled?: BoolFieldUpdateOperationsInput | boolean
    hasToken?: BoolFieldUpdateOperationsInput | boolean
    externalId?: NullableStringFieldUpdateOperationsInput | string | null
    lastSyncedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    lastError?: NullableStringFieldUpdateOperationsInput | string | null
    metadataJson?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PlatformIntegrationConnectionUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    platformTenantId?: StringFieldUpdateOperationsInput | string
    provider?: StringFieldUpdateOperationsInput | string
    app?: StringFieldUpdateOperationsInput | string
    status?: StringFieldUpdateOperationsInput | string
    enabled?: BoolFieldUpdateOperationsInput | boolean
    hasToken?: BoolFieldUpdateOperationsInput | boolean
    externalId?: NullableStringFieldUpdateOperationsInput | string | null
    lastSyncedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    lastError?: NullableStringFieldUpdateOperationsInput | string | null
    metadataJson?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PlatformSsoConfigCreateInput = {
    id?: string
    provider?: string
    enabled?: boolean
    autoProvision?: boolean
    domain?: string | null
    enforceSso?: boolean
    metadataJson?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    platformTenant: PlatformTenantCreateNestedOneWithoutSsoConfigInput
  }

  export type PlatformSsoConfigUncheckedCreateInput = {
    id?: string
    platformTenantId: string
    provider?: string
    enabled?: boolean
    autoProvision?: boolean
    domain?: string | null
    enforceSso?: boolean
    metadataJson?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type PlatformSsoConfigUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    provider?: StringFieldUpdateOperationsInput | string
    enabled?: BoolFieldUpdateOperationsInput | boolean
    autoProvision?: BoolFieldUpdateOperationsInput | boolean
    domain?: NullableStringFieldUpdateOperationsInput | string | null
    enforceSso?: BoolFieldUpdateOperationsInput | boolean
    metadataJson?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    platformTenant?: PlatformTenantUpdateOneRequiredWithoutSsoConfigNestedInput
  }

  export type PlatformSsoConfigUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    platformTenantId?: StringFieldUpdateOperationsInput | string
    provider?: StringFieldUpdateOperationsInput | string
    enabled?: BoolFieldUpdateOperationsInput | boolean
    autoProvision?: BoolFieldUpdateOperationsInput | boolean
    domain?: NullableStringFieldUpdateOperationsInput | string | null
    enforceSso?: BoolFieldUpdateOperationsInput | boolean
    metadataJson?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PlatformSsoConfigCreateManyInput = {
    id?: string
    platformTenantId: string
    provider?: string
    enabled?: boolean
    autoProvision?: boolean
    domain?: string | null
    enforceSso?: boolean
    metadataJson?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type PlatformSsoConfigUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    provider?: StringFieldUpdateOperationsInput | string
    enabled?: BoolFieldUpdateOperationsInput | boolean
    autoProvision?: BoolFieldUpdateOperationsInput | boolean
    domain?: NullableStringFieldUpdateOperationsInput | string | null
    enforceSso?: BoolFieldUpdateOperationsInput | boolean
    metadataJson?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PlatformSsoConfigUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    platformTenantId?: StringFieldUpdateOperationsInput | string
    provider?: StringFieldUpdateOperationsInput | string
    enabled?: BoolFieldUpdateOperationsInput | boolean
    autoProvision?: BoolFieldUpdateOperationsInput | boolean
    domain?: NullableStringFieldUpdateOperationsInput | string | null
    enforceSso?: BoolFieldUpdateOperationsInput | boolean
    metadataJson?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PlatformDataResidencyCreateInput = {
    id?: string
    primaryRegion?: string
    backupRegion?: string | null
    complianceJson?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    platformTenant: PlatformTenantCreateNestedOneWithoutDataResidencyInput
  }

  export type PlatformDataResidencyUncheckedCreateInput = {
    id?: string
    platformTenantId: string
    primaryRegion?: string
    backupRegion?: string | null
    complianceJson?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type PlatformDataResidencyUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    primaryRegion?: StringFieldUpdateOperationsInput | string
    backupRegion?: NullableStringFieldUpdateOperationsInput | string | null
    complianceJson?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    platformTenant?: PlatformTenantUpdateOneRequiredWithoutDataResidencyNestedInput
  }

  export type PlatformDataResidencyUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    platformTenantId?: StringFieldUpdateOperationsInput | string
    primaryRegion?: StringFieldUpdateOperationsInput | string
    backupRegion?: NullableStringFieldUpdateOperationsInput | string | null
    complianceJson?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PlatformDataResidencyCreateManyInput = {
    id?: string
    platformTenantId: string
    primaryRegion?: string
    backupRegion?: string | null
    complianceJson?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type PlatformDataResidencyUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    primaryRegion?: StringFieldUpdateOperationsInput | string
    backupRegion?: NullableStringFieldUpdateOperationsInput | string | null
    complianceJson?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PlatformDataResidencyUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    platformTenantId?: StringFieldUpdateOperationsInput | string
    primaryRegion?: StringFieldUpdateOperationsInput | string
    backupRegion?: NullableStringFieldUpdateOperationsInput | string | null
    complianceJson?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PlatformUserCreateInput = {
    id?: string
    email: string
    passwordHash: string
    name: string
    atsUserId?: string | null
    hrmsAuthUserId?: string | null
    role?: string
    isActive?: boolean
    mustChangePassword?: boolean
    inviteToken?: string | null
    inviteTokenExpiry?: Date | string | null
    tokenVersion?: number
    lastLoginAt?: Date | string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    platformTenant?: PlatformTenantCreateNestedOneWithoutUsersInput
    sessions?: PlatformUserSessionCreateNestedManyWithoutUserInput
  }

  export type PlatformUserUncheckedCreateInput = {
    id?: string
    email: string
    passwordHash: string
    name: string
    platformTenantId?: string | null
    atsUserId?: string | null
    hrmsAuthUserId?: string | null
    role?: string
    isActive?: boolean
    mustChangePassword?: boolean
    inviteToken?: string | null
    inviteTokenExpiry?: Date | string | null
    tokenVersion?: number
    lastLoginAt?: Date | string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    sessions?: PlatformUserSessionUncheckedCreateNestedManyWithoutUserInput
  }

  export type PlatformUserUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    email?: StringFieldUpdateOperationsInput | string
    passwordHash?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    atsUserId?: NullableStringFieldUpdateOperationsInput | string | null
    hrmsAuthUserId?: NullableStringFieldUpdateOperationsInput | string | null
    role?: StringFieldUpdateOperationsInput | string
    isActive?: BoolFieldUpdateOperationsInput | boolean
    mustChangePassword?: BoolFieldUpdateOperationsInput | boolean
    inviteToken?: NullableStringFieldUpdateOperationsInput | string | null
    inviteTokenExpiry?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    tokenVersion?: IntFieldUpdateOperationsInput | number
    lastLoginAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    platformTenant?: PlatformTenantUpdateOneWithoutUsersNestedInput
    sessions?: PlatformUserSessionUpdateManyWithoutUserNestedInput
  }

  export type PlatformUserUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    email?: StringFieldUpdateOperationsInput | string
    passwordHash?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    platformTenantId?: NullableStringFieldUpdateOperationsInput | string | null
    atsUserId?: NullableStringFieldUpdateOperationsInput | string | null
    hrmsAuthUserId?: NullableStringFieldUpdateOperationsInput | string | null
    role?: StringFieldUpdateOperationsInput | string
    isActive?: BoolFieldUpdateOperationsInput | boolean
    mustChangePassword?: BoolFieldUpdateOperationsInput | boolean
    inviteToken?: NullableStringFieldUpdateOperationsInput | string | null
    inviteTokenExpiry?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    tokenVersion?: IntFieldUpdateOperationsInput | number
    lastLoginAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    sessions?: PlatformUserSessionUncheckedUpdateManyWithoutUserNestedInput
  }

  export type PlatformUserCreateManyInput = {
    id?: string
    email: string
    passwordHash: string
    name: string
    platformTenantId?: string | null
    atsUserId?: string | null
    hrmsAuthUserId?: string | null
    role?: string
    isActive?: boolean
    mustChangePassword?: boolean
    inviteToken?: string | null
    inviteTokenExpiry?: Date | string | null
    tokenVersion?: number
    lastLoginAt?: Date | string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type PlatformUserUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    email?: StringFieldUpdateOperationsInput | string
    passwordHash?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    atsUserId?: NullableStringFieldUpdateOperationsInput | string | null
    hrmsAuthUserId?: NullableStringFieldUpdateOperationsInput | string | null
    role?: StringFieldUpdateOperationsInput | string
    isActive?: BoolFieldUpdateOperationsInput | boolean
    mustChangePassword?: BoolFieldUpdateOperationsInput | boolean
    inviteToken?: NullableStringFieldUpdateOperationsInput | string | null
    inviteTokenExpiry?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    tokenVersion?: IntFieldUpdateOperationsInput | number
    lastLoginAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PlatformUserUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    email?: StringFieldUpdateOperationsInput | string
    passwordHash?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    platformTenantId?: NullableStringFieldUpdateOperationsInput | string | null
    atsUserId?: NullableStringFieldUpdateOperationsInput | string | null
    hrmsAuthUserId?: NullableStringFieldUpdateOperationsInput | string | null
    role?: StringFieldUpdateOperationsInput | string
    isActive?: BoolFieldUpdateOperationsInput | boolean
    mustChangePassword?: BoolFieldUpdateOperationsInput | boolean
    inviteToken?: NullableStringFieldUpdateOperationsInput | string | null
    inviteTokenExpiry?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    tokenVersion?: IntFieldUpdateOperationsInput | number
    lastLoginAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PlatformUserSessionCreateInput = {
    id?: string
    ipAddress?: string | null
    userAgent?: string | null
    createdAt?: Date | string
    lastSeenAt?: Date | string
    expiresAt: Date | string
    revokedAt?: Date | string | null
    user: PlatformUserCreateNestedOneWithoutSessionsInput
  }

  export type PlatformUserSessionUncheckedCreateInput = {
    id?: string
    userId: string
    ipAddress?: string | null
    userAgent?: string | null
    createdAt?: Date | string
    lastSeenAt?: Date | string
    expiresAt: Date | string
    revokedAt?: Date | string | null
  }

  export type PlatformUserSessionUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    ipAddress?: NullableStringFieldUpdateOperationsInput | string | null
    userAgent?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    lastSeenAt?: DateTimeFieldUpdateOperationsInput | Date | string
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    revokedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    user?: PlatformUserUpdateOneRequiredWithoutSessionsNestedInput
  }

  export type PlatformUserSessionUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    userId?: StringFieldUpdateOperationsInput | string
    ipAddress?: NullableStringFieldUpdateOperationsInput | string | null
    userAgent?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    lastSeenAt?: DateTimeFieldUpdateOperationsInput | Date | string
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    revokedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
  }

  export type PlatformUserSessionCreateManyInput = {
    id?: string
    userId: string
    ipAddress?: string | null
    userAgent?: string | null
    createdAt?: Date | string
    lastSeenAt?: Date | string
    expiresAt: Date | string
    revokedAt?: Date | string | null
  }

  export type PlatformUserSessionUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    ipAddress?: NullableStringFieldUpdateOperationsInput | string | null
    userAgent?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    lastSeenAt?: DateTimeFieldUpdateOperationsInput | Date | string
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    revokedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
  }

  export type PlatformUserSessionUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    userId?: StringFieldUpdateOperationsInput | string
    ipAddress?: NullableStringFieldUpdateOperationsInput | string | null
    userAgent?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    lastSeenAt?: DateTimeFieldUpdateOperationsInput | Date | string
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    revokedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
  }

  export type PlatformIpAllowlistCreateInput = {
    id?: string
    cidr: string
    label?: string | null
    createdBy?: string | null
    createdAt?: Date | string
    platformTenant: PlatformTenantCreateNestedOneWithoutIpAllowlistInput
  }

  export type PlatformIpAllowlistUncheckedCreateInput = {
    id?: string
    platformTenantId: string
    cidr: string
    label?: string | null
    createdBy?: string | null
    createdAt?: Date | string
  }

  export type PlatformIpAllowlistUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    cidr?: StringFieldUpdateOperationsInput | string
    label?: NullableStringFieldUpdateOperationsInput | string | null
    createdBy?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    platformTenant?: PlatformTenantUpdateOneRequiredWithoutIpAllowlistNestedInput
  }

  export type PlatformIpAllowlistUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    platformTenantId?: StringFieldUpdateOperationsInput | string
    cidr?: StringFieldUpdateOperationsInput | string
    label?: NullableStringFieldUpdateOperationsInput | string | null
    createdBy?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PlatformIpAllowlistCreateManyInput = {
    id?: string
    platformTenantId: string
    cidr: string
    label?: string | null
    createdBy?: string | null
    createdAt?: Date | string
  }

  export type PlatformIpAllowlistUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    cidr?: StringFieldUpdateOperationsInput | string
    label?: NullableStringFieldUpdateOperationsInput | string | null
    createdBy?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PlatformIpAllowlistUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    platformTenantId?: StringFieldUpdateOperationsInput | string
    cidr?: StringFieldUpdateOperationsInput | string
    label?: NullableStringFieldUpdateOperationsInput | string | null
    createdBy?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PlatformAuditLogCreateInput = {
    id?: string
    action: string
    app?: string
    performedBy: string
    performedByEmail?: string | null
    targetTenantId?: string | null
    targetTenantName?: string | null
    metadata?: string | null
    createdAt?: Date | string
  }

  export type PlatformAuditLogUncheckedCreateInput = {
    id?: string
    action: string
    app?: string
    performedBy: string
    performedByEmail?: string | null
    targetTenantId?: string | null
    targetTenantName?: string | null
    metadata?: string | null
    createdAt?: Date | string
  }

  export type PlatformAuditLogUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    action?: StringFieldUpdateOperationsInput | string
    app?: StringFieldUpdateOperationsInput | string
    performedBy?: StringFieldUpdateOperationsInput | string
    performedByEmail?: NullableStringFieldUpdateOperationsInput | string | null
    targetTenantId?: NullableStringFieldUpdateOperationsInput | string | null
    targetTenantName?: NullableStringFieldUpdateOperationsInput | string | null
    metadata?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PlatformAuditLogUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    action?: StringFieldUpdateOperationsInput | string
    app?: StringFieldUpdateOperationsInput | string
    performedBy?: StringFieldUpdateOperationsInput | string
    performedByEmail?: NullableStringFieldUpdateOperationsInput | string | null
    targetTenantId?: NullableStringFieldUpdateOperationsInput | string | null
    targetTenantName?: NullableStringFieldUpdateOperationsInput | string | null
    metadata?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PlatformAuditLogCreateManyInput = {
    id?: string
    action: string
    app?: string
    performedBy: string
    performedByEmail?: string | null
    targetTenantId?: string | null
    targetTenantName?: string | null
    metadata?: string | null
    createdAt?: Date | string
  }

  export type PlatformAuditLogUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    action?: StringFieldUpdateOperationsInput | string
    app?: StringFieldUpdateOperationsInput | string
    performedBy?: StringFieldUpdateOperationsInput | string
    performedByEmail?: NullableStringFieldUpdateOperationsInput | string | null
    targetTenantId?: NullableStringFieldUpdateOperationsInput | string | null
    targetTenantName?: NullableStringFieldUpdateOperationsInput | string | null
    metadata?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PlatformAuditLogUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    action?: StringFieldUpdateOperationsInput | string
    app?: StringFieldUpdateOperationsInput | string
    performedBy?: StringFieldUpdateOperationsInput | string
    performedByEmail?: NullableStringFieldUpdateOperationsInput | string | null
    targetTenantId?: NullableStringFieldUpdateOperationsInput | string | null
    targetTenantName?: NullableStringFieldUpdateOperationsInput | string | null
    metadata?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type VendorLicenseCreateInput = {
    id?: string
    keyHash: string
    keyPrefix: string
    label: string
    clientName?: string | null
    clientEmail?: string | null
    status?: string
    maxInstalls?: number
    notes?: string | null
    createdAt?: Date | string
    revokedAt?: Date | string | null
    installs?: VendorInstallCreateNestedManyWithoutLicenseInput
  }

  export type VendorLicenseUncheckedCreateInput = {
    id?: string
    keyHash: string
    keyPrefix: string
    label: string
    clientName?: string | null
    clientEmail?: string | null
    status?: string
    maxInstalls?: number
    notes?: string | null
    createdAt?: Date | string
    revokedAt?: Date | string | null
    installs?: VendorInstallUncheckedCreateNestedManyWithoutLicenseInput
  }

  export type VendorLicenseUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    keyHash?: StringFieldUpdateOperationsInput | string
    keyPrefix?: StringFieldUpdateOperationsInput | string
    label?: StringFieldUpdateOperationsInput | string
    clientName?: NullableStringFieldUpdateOperationsInput | string | null
    clientEmail?: NullableStringFieldUpdateOperationsInput | string | null
    status?: StringFieldUpdateOperationsInput | string
    maxInstalls?: IntFieldUpdateOperationsInput | number
    notes?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    revokedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    installs?: VendorInstallUpdateManyWithoutLicenseNestedInput
  }

  export type VendorLicenseUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    keyHash?: StringFieldUpdateOperationsInput | string
    keyPrefix?: StringFieldUpdateOperationsInput | string
    label?: StringFieldUpdateOperationsInput | string
    clientName?: NullableStringFieldUpdateOperationsInput | string | null
    clientEmail?: NullableStringFieldUpdateOperationsInput | string | null
    status?: StringFieldUpdateOperationsInput | string
    maxInstalls?: IntFieldUpdateOperationsInput | number
    notes?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    revokedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    installs?: VendorInstallUncheckedUpdateManyWithoutLicenseNestedInput
  }

  export type VendorLicenseCreateManyInput = {
    id?: string
    keyHash: string
    keyPrefix: string
    label: string
    clientName?: string | null
    clientEmail?: string | null
    status?: string
    maxInstalls?: number
    notes?: string | null
    createdAt?: Date | string
    revokedAt?: Date | string | null
  }

  export type VendorLicenseUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    keyHash?: StringFieldUpdateOperationsInput | string
    keyPrefix?: StringFieldUpdateOperationsInput | string
    label?: StringFieldUpdateOperationsInput | string
    clientName?: NullableStringFieldUpdateOperationsInput | string | null
    clientEmail?: NullableStringFieldUpdateOperationsInput | string | null
    status?: StringFieldUpdateOperationsInput | string
    maxInstalls?: IntFieldUpdateOperationsInput | number
    notes?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    revokedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
  }

  export type VendorLicenseUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    keyHash?: StringFieldUpdateOperationsInput | string
    keyPrefix?: StringFieldUpdateOperationsInput | string
    label?: StringFieldUpdateOperationsInput | string
    clientName?: NullableStringFieldUpdateOperationsInput | string | null
    clientEmail?: NullableStringFieldUpdateOperationsInput | string | null
    status?: StringFieldUpdateOperationsInput | string
    maxInstalls?: IntFieldUpdateOperationsInput | number
    notes?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    revokedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
  }

  export type VendorInstallCreateInput = {
    id?: string
    installId: string
    domain: string
    operatorEmail?: string | null
    appVersion?: string | null
    tenantCount?: number
    lastSeenAt: Date | string
    createdAt?: Date | string
    license: VendorLicenseCreateNestedOneWithoutInstallsInput
  }

  export type VendorInstallUncheckedCreateInput = {
    id?: string
    licenseId: string
    installId: string
    domain: string
    operatorEmail?: string | null
    appVersion?: string | null
    tenantCount?: number
    lastSeenAt: Date | string
    createdAt?: Date | string
  }

  export type VendorInstallUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    installId?: StringFieldUpdateOperationsInput | string
    domain?: StringFieldUpdateOperationsInput | string
    operatorEmail?: NullableStringFieldUpdateOperationsInput | string | null
    appVersion?: NullableStringFieldUpdateOperationsInput | string | null
    tenantCount?: IntFieldUpdateOperationsInput | number
    lastSeenAt?: DateTimeFieldUpdateOperationsInput | Date | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    license?: VendorLicenseUpdateOneRequiredWithoutInstallsNestedInput
  }

  export type VendorInstallUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    licenseId?: StringFieldUpdateOperationsInput | string
    installId?: StringFieldUpdateOperationsInput | string
    domain?: StringFieldUpdateOperationsInput | string
    operatorEmail?: NullableStringFieldUpdateOperationsInput | string | null
    appVersion?: NullableStringFieldUpdateOperationsInput | string | null
    tenantCount?: IntFieldUpdateOperationsInput | number
    lastSeenAt?: DateTimeFieldUpdateOperationsInput | Date | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type VendorInstallCreateManyInput = {
    id?: string
    licenseId: string
    installId: string
    domain: string
    operatorEmail?: string | null
    appVersion?: string | null
    tenantCount?: number
    lastSeenAt: Date | string
    createdAt?: Date | string
  }

  export type VendorInstallUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    installId?: StringFieldUpdateOperationsInput | string
    domain?: StringFieldUpdateOperationsInput | string
    operatorEmail?: NullableStringFieldUpdateOperationsInput | string | null
    appVersion?: NullableStringFieldUpdateOperationsInput | string | null
    tenantCount?: IntFieldUpdateOperationsInput | number
    lastSeenAt?: DateTimeFieldUpdateOperationsInput | Date | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type VendorInstallUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    licenseId?: StringFieldUpdateOperationsInput | string
    installId?: StringFieldUpdateOperationsInput | string
    domain?: StringFieldUpdateOperationsInput | string
    operatorEmail?: NullableStringFieldUpdateOperationsInput | string | null
    appVersion?: NullableStringFieldUpdateOperationsInput | string | null
    tenantCount?: IntFieldUpdateOperationsInput | number
    lastSeenAt?: DateTimeFieldUpdateOperationsInput | Date | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type StringFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel>
    in?: string[]
    notIn?: string[]
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    not?: NestedStringFilter<$PrismaModel> | string
  }

  export type BoolFilter<$PrismaModel = never> = {
    equals?: boolean | BooleanFieldRefInput<$PrismaModel>
    not?: NestedBoolFilter<$PrismaModel> | boolean
  }

  export type DateTimeNullableFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel> | null
    in?: Date[] | string[] | null
    notIn?: Date[] | string[] | null
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeNullableFilter<$PrismaModel> | Date | string | null
  }

  export type StringNullableFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel> | null
    in?: string[] | null
    notIn?: string[] | null
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    not?: NestedStringNullableFilter<$PrismaModel> | string | null
  }

  export type DateTimeFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    in?: Date[] | string[]
    notIn?: Date[] | string[]
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeFilter<$PrismaModel> | Date | string
  }

  export type SortOrderInput = {
    sort: SortOrder
    nulls?: NullsOrder
  }

  export type BlogPostCountOrderByAggregateInput = {
    id?: SortOrder
    slug?: SortOrder
    title?: SortOrder
    excerpt?: SortOrder
    content?: SortOrder
    coverGradient?: SortOrder
    category?: SortOrder
    readTime?: SortOrder
    featured?: SortOrder
    published?: SortOrder
    publishedAt?: SortOrder
    titleMk?: SortOrder
    excerptMk?: SortOrder
    contentMk?: SortOrder
    categoryMk?: SortOrder
    readTimeMk?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type BlogPostMaxOrderByAggregateInput = {
    id?: SortOrder
    slug?: SortOrder
    title?: SortOrder
    excerpt?: SortOrder
    content?: SortOrder
    coverGradient?: SortOrder
    category?: SortOrder
    readTime?: SortOrder
    featured?: SortOrder
    published?: SortOrder
    publishedAt?: SortOrder
    titleMk?: SortOrder
    excerptMk?: SortOrder
    contentMk?: SortOrder
    categoryMk?: SortOrder
    readTimeMk?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type BlogPostMinOrderByAggregateInput = {
    id?: SortOrder
    slug?: SortOrder
    title?: SortOrder
    excerpt?: SortOrder
    content?: SortOrder
    coverGradient?: SortOrder
    category?: SortOrder
    readTime?: SortOrder
    featured?: SortOrder
    published?: SortOrder
    publishedAt?: SortOrder
    titleMk?: SortOrder
    excerptMk?: SortOrder
    contentMk?: SortOrder
    categoryMk?: SortOrder
    readTimeMk?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type StringWithAggregatesFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel>
    in?: string[]
    notIn?: string[]
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    not?: NestedStringWithAggregatesFilter<$PrismaModel> | string
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedStringFilter<$PrismaModel>
    _max?: NestedStringFilter<$PrismaModel>
  }

  export type BoolWithAggregatesFilter<$PrismaModel = never> = {
    equals?: boolean | BooleanFieldRefInput<$PrismaModel>
    not?: NestedBoolWithAggregatesFilter<$PrismaModel> | boolean
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedBoolFilter<$PrismaModel>
    _max?: NestedBoolFilter<$PrismaModel>
  }

  export type DateTimeNullableWithAggregatesFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel> | null
    in?: Date[] | string[] | null
    notIn?: Date[] | string[] | null
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeNullableWithAggregatesFilter<$PrismaModel> | Date | string | null
    _count?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedDateTimeNullableFilter<$PrismaModel>
    _max?: NestedDateTimeNullableFilter<$PrismaModel>
  }

  export type StringNullableWithAggregatesFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel> | null
    in?: string[] | null
    notIn?: string[] | null
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    not?: NestedStringNullableWithAggregatesFilter<$PrismaModel> | string | null
    _count?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedStringNullableFilter<$PrismaModel>
    _max?: NestedStringNullableFilter<$PrismaModel>
  }

  export type DateTimeWithAggregatesFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    in?: Date[] | string[]
    notIn?: Date[] | string[]
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeWithAggregatesFilter<$PrismaModel> | Date | string
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedDateTimeFilter<$PrismaModel>
    _max?: NestedDateTimeFilter<$PrismaModel>
  }

  export type AdminSessionCountOrderByAggregateInput = {
    id?: SortOrder
    token?: SortOrder
    expiresAt?: SortOrder
    createdAt?: SortOrder
  }

  export type AdminSessionMaxOrderByAggregateInput = {
    id?: SortOrder
    token?: SortOrder
    expiresAt?: SortOrder
    createdAt?: SortOrder
  }

  export type AdminSessionMinOrderByAggregateInput = {
    id?: SortOrder
    token?: SortOrder
    expiresAt?: SortOrder
    createdAt?: SortOrder
  }

  export type PlatformUserListRelationFilter = {
    every?: PlatformUserWhereInput
    some?: PlatformUserWhereInput
    none?: PlatformUserWhereInput
  }

  export type PlatformIntegrationConnectionListRelationFilter = {
    every?: PlatformIntegrationConnectionWhereInput
    some?: PlatformIntegrationConnectionWhereInput
    none?: PlatformIntegrationConnectionWhereInput
  }

  export type PlatformSsoConfigNullableScalarRelationFilter = {
    is?: PlatformSsoConfigWhereInput | null
    isNot?: PlatformSsoConfigWhereInput | null
  }

  export type PlatformDataResidencyNullableScalarRelationFilter = {
    is?: PlatformDataResidencyWhereInput | null
    isNot?: PlatformDataResidencyWhereInput | null
  }

  export type PlatformIpAllowlistListRelationFilter = {
    every?: PlatformIpAllowlistWhereInput
    some?: PlatformIpAllowlistWhereInput
    none?: PlatformIpAllowlistWhereInput
  }

  export type PlatformUserOrderByRelationAggregateInput = {
    _count?: SortOrder
  }

  export type PlatformIntegrationConnectionOrderByRelationAggregateInput = {
    _count?: SortOrder
  }

  export type PlatformIpAllowlistOrderByRelationAggregateInput = {
    _count?: SortOrder
  }

  export type PlatformTenantCountOrderByAggregateInput = {
    id?: SortOrder
    name?: SortOrder
    slug?: SortOrder
    atsOrgId?: SortOrder
    hrmsCompanyId?: SortOrder
    ownerUserId?: SortOrder
    isSuspended?: SortOrder
    suspendedAt?: SortOrder
    atsPlan?: SortOrder
    hrmsPlan?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type PlatformTenantMaxOrderByAggregateInput = {
    id?: SortOrder
    name?: SortOrder
    slug?: SortOrder
    atsOrgId?: SortOrder
    hrmsCompanyId?: SortOrder
    ownerUserId?: SortOrder
    isSuspended?: SortOrder
    suspendedAt?: SortOrder
    atsPlan?: SortOrder
    hrmsPlan?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type PlatformTenantMinOrderByAggregateInput = {
    id?: SortOrder
    name?: SortOrder
    slug?: SortOrder
    atsOrgId?: SortOrder
    hrmsCompanyId?: SortOrder
    ownerUserId?: SortOrder
    isSuspended?: SortOrder
    suspendedAt?: SortOrder
    atsPlan?: SortOrder
    hrmsPlan?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type PlatformTenantScalarRelationFilter = {
    is?: PlatformTenantWhereInput
    isNot?: PlatformTenantWhereInput
  }

  export type PlatformIntegrationConnectionPlatformTenantIdProviderAppCompoundUniqueInput = {
    platformTenantId: string
    provider: string
    app: string
  }

  export type PlatformIntegrationConnectionCountOrderByAggregateInput = {
    id?: SortOrder
    platformTenantId?: SortOrder
    provider?: SortOrder
    app?: SortOrder
    status?: SortOrder
    enabled?: SortOrder
    hasToken?: SortOrder
    externalId?: SortOrder
    lastSyncedAt?: SortOrder
    lastError?: SortOrder
    metadataJson?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type PlatformIntegrationConnectionMaxOrderByAggregateInput = {
    id?: SortOrder
    platformTenantId?: SortOrder
    provider?: SortOrder
    app?: SortOrder
    status?: SortOrder
    enabled?: SortOrder
    hasToken?: SortOrder
    externalId?: SortOrder
    lastSyncedAt?: SortOrder
    lastError?: SortOrder
    metadataJson?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type PlatformIntegrationConnectionMinOrderByAggregateInput = {
    id?: SortOrder
    platformTenantId?: SortOrder
    provider?: SortOrder
    app?: SortOrder
    status?: SortOrder
    enabled?: SortOrder
    hasToken?: SortOrder
    externalId?: SortOrder
    lastSyncedAt?: SortOrder
    lastError?: SortOrder
    metadataJson?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type PlatformSsoConfigCountOrderByAggregateInput = {
    id?: SortOrder
    platformTenantId?: SortOrder
    provider?: SortOrder
    enabled?: SortOrder
    autoProvision?: SortOrder
    domain?: SortOrder
    enforceSso?: SortOrder
    metadataJson?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type PlatformSsoConfigMaxOrderByAggregateInput = {
    id?: SortOrder
    platformTenantId?: SortOrder
    provider?: SortOrder
    enabled?: SortOrder
    autoProvision?: SortOrder
    domain?: SortOrder
    enforceSso?: SortOrder
    metadataJson?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type PlatformSsoConfigMinOrderByAggregateInput = {
    id?: SortOrder
    platformTenantId?: SortOrder
    provider?: SortOrder
    enabled?: SortOrder
    autoProvision?: SortOrder
    domain?: SortOrder
    enforceSso?: SortOrder
    metadataJson?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type PlatformDataResidencyCountOrderByAggregateInput = {
    id?: SortOrder
    platformTenantId?: SortOrder
    primaryRegion?: SortOrder
    backupRegion?: SortOrder
    complianceJson?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type PlatformDataResidencyMaxOrderByAggregateInput = {
    id?: SortOrder
    platformTenantId?: SortOrder
    primaryRegion?: SortOrder
    backupRegion?: SortOrder
    complianceJson?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type PlatformDataResidencyMinOrderByAggregateInput = {
    id?: SortOrder
    platformTenantId?: SortOrder
    primaryRegion?: SortOrder
    backupRegion?: SortOrder
    complianceJson?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type IntFilter<$PrismaModel = never> = {
    equals?: number | IntFieldRefInput<$PrismaModel>
    in?: number[]
    notIn?: number[]
    lt?: number | IntFieldRefInput<$PrismaModel>
    lte?: number | IntFieldRefInput<$PrismaModel>
    gt?: number | IntFieldRefInput<$PrismaModel>
    gte?: number | IntFieldRefInput<$PrismaModel>
    not?: NestedIntFilter<$PrismaModel> | number
  }

  export type PlatformTenantNullableScalarRelationFilter = {
    is?: PlatformTenantWhereInput | null
    isNot?: PlatformTenantWhereInput | null
  }

  export type PlatformUserSessionListRelationFilter = {
    every?: PlatformUserSessionWhereInput
    some?: PlatformUserSessionWhereInput
    none?: PlatformUserSessionWhereInput
  }

  export type PlatformUserSessionOrderByRelationAggregateInput = {
    _count?: SortOrder
  }

  export type PlatformUserCountOrderByAggregateInput = {
    id?: SortOrder
    email?: SortOrder
    passwordHash?: SortOrder
    name?: SortOrder
    platformTenantId?: SortOrder
    atsUserId?: SortOrder
    hrmsAuthUserId?: SortOrder
    role?: SortOrder
    isActive?: SortOrder
    mustChangePassword?: SortOrder
    inviteToken?: SortOrder
    inviteTokenExpiry?: SortOrder
    tokenVersion?: SortOrder
    lastLoginAt?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type PlatformUserAvgOrderByAggregateInput = {
    tokenVersion?: SortOrder
  }

  export type PlatformUserMaxOrderByAggregateInput = {
    id?: SortOrder
    email?: SortOrder
    passwordHash?: SortOrder
    name?: SortOrder
    platformTenantId?: SortOrder
    atsUserId?: SortOrder
    hrmsAuthUserId?: SortOrder
    role?: SortOrder
    isActive?: SortOrder
    mustChangePassword?: SortOrder
    inviteToken?: SortOrder
    inviteTokenExpiry?: SortOrder
    tokenVersion?: SortOrder
    lastLoginAt?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type PlatformUserMinOrderByAggregateInput = {
    id?: SortOrder
    email?: SortOrder
    passwordHash?: SortOrder
    name?: SortOrder
    platformTenantId?: SortOrder
    atsUserId?: SortOrder
    hrmsAuthUserId?: SortOrder
    role?: SortOrder
    isActive?: SortOrder
    mustChangePassword?: SortOrder
    inviteToken?: SortOrder
    inviteTokenExpiry?: SortOrder
    tokenVersion?: SortOrder
    lastLoginAt?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type PlatformUserSumOrderByAggregateInput = {
    tokenVersion?: SortOrder
  }

  export type IntWithAggregatesFilter<$PrismaModel = never> = {
    equals?: number | IntFieldRefInput<$PrismaModel>
    in?: number[]
    notIn?: number[]
    lt?: number | IntFieldRefInput<$PrismaModel>
    lte?: number | IntFieldRefInput<$PrismaModel>
    gt?: number | IntFieldRefInput<$PrismaModel>
    gte?: number | IntFieldRefInput<$PrismaModel>
    not?: NestedIntWithAggregatesFilter<$PrismaModel> | number
    _count?: NestedIntFilter<$PrismaModel>
    _avg?: NestedFloatFilter<$PrismaModel>
    _sum?: NestedIntFilter<$PrismaModel>
    _min?: NestedIntFilter<$PrismaModel>
    _max?: NestedIntFilter<$PrismaModel>
  }

  export type PlatformUserScalarRelationFilter = {
    is?: PlatformUserWhereInput
    isNot?: PlatformUserWhereInput
  }

  export type PlatformUserSessionCountOrderByAggregateInput = {
    id?: SortOrder
    userId?: SortOrder
    ipAddress?: SortOrder
    userAgent?: SortOrder
    createdAt?: SortOrder
    lastSeenAt?: SortOrder
    expiresAt?: SortOrder
    revokedAt?: SortOrder
  }

  export type PlatformUserSessionMaxOrderByAggregateInput = {
    id?: SortOrder
    userId?: SortOrder
    ipAddress?: SortOrder
    userAgent?: SortOrder
    createdAt?: SortOrder
    lastSeenAt?: SortOrder
    expiresAt?: SortOrder
    revokedAt?: SortOrder
  }

  export type PlatformUserSessionMinOrderByAggregateInput = {
    id?: SortOrder
    userId?: SortOrder
    ipAddress?: SortOrder
    userAgent?: SortOrder
    createdAt?: SortOrder
    lastSeenAt?: SortOrder
    expiresAt?: SortOrder
    revokedAt?: SortOrder
  }

  export type PlatformIpAllowlistPlatformTenantIdCidrCompoundUniqueInput = {
    platformTenantId: string
    cidr: string
  }

  export type PlatformIpAllowlistCountOrderByAggregateInput = {
    id?: SortOrder
    platformTenantId?: SortOrder
    cidr?: SortOrder
    label?: SortOrder
    createdBy?: SortOrder
    createdAt?: SortOrder
  }

  export type PlatformIpAllowlistMaxOrderByAggregateInput = {
    id?: SortOrder
    platformTenantId?: SortOrder
    cidr?: SortOrder
    label?: SortOrder
    createdBy?: SortOrder
    createdAt?: SortOrder
  }

  export type PlatformIpAllowlistMinOrderByAggregateInput = {
    id?: SortOrder
    platformTenantId?: SortOrder
    cidr?: SortOrder
    label?: SortOrder
    createdBy?: SortOrder
    createdAt?: SortOrder
  }

  export type PlatformAuditLogCountOrderByAggregateInput = {
    id?: SortOrder
    action?: SortOrder
    app?: SortOrder
    performedBy?: SortOrder
    performedByEmail?: SortOrder
    targetTenantId?: SortOrder
    targetTenantName?: SortOrder
    metadata?: SortOrder
    createdAt?: SortOrder
  }

  export type PlatformAuditLogMaxOrderByAggregateInput = {
    id?: SortOrder
    action?: SortOrder
    app?: SortOrder
    performedBy?: SortOrder
    performedByEmail?: SortOrder
    targetTenantId?: SortOrder
    targetTenantName?: SortOrder
    metadata?: SortOrder
    createdAt?: SortOrder
  }

  export type PlatformAuditLogMinOrderByAggregateInput = {
    id?: SortOrder
    action?: SortOrder
    app?: SortOrder
    performedBy?: SortOrder
    performedByEmail?: SortOrder
    targetTenantId?: SortOrder
    targetTenantName?: SortOrder
    metadata?: SortOrder
    createdAt?: SortOrder
  }

  export type VendorInstallListRelationFilter = {
    every?: VendorInstallWhereInput
    some?: VendorInstallWhereInput
    none?: VendorInstallWhereInput
  }

  export type VendorInstallOrderByRelationAggregateInput = {
    _count?: SortOrder
  }

  export type VendorLicenseCountOrderByAggregateInput = {
    id?: SortOrder
    keyHash?: SortOrder
    keyPrefix?: SortOrder
    label?: SortOrder
    clientName?: SortOrder
    clientEmail?: SortOrder
    status?: SortOrder
    maxInstalls?: SortOrder
    notes?: SortOrder
    createdAt?: SortOrder
    revokedAt?: SortOrder
  }

  export type VendorLicenseAvgOrderByAggregateInput = {
    maxInstalls?: SortOrder
  }

  export type VendorLicenseMaxOrderByAggregateInput = {
    id?: SortOrder
    keyHash?: SortOrder
    keyPrefix?: SortOrder
    label?: SortOrder
    clientName?: SortOrder
    clientEmail?: SortOrder
    status?: SortOrder
    maxInstalls?: SortOrder
    notes?: SortOrder
    createdAt?: SortOrder
    revokedAt?: SortOrder
  }

  export type VendorLicenseMinOrderByAggregateInput = {
    id?: SortOrder
    keyHash?: SortOrder
    keyPrefix?: SortOrder
    label?: SortOrder
    clientName?: SortOrder
    clientEmail?: SortOrder
    status?: SortOrder
    maxInstalls?: SortOrder
    notes?: SortOrder
    createdAt?: SortOrder
    revokedAt?: SortOrder
  }

  export type VendorLicenseSumOrderByAggregateInput = {
    maxInstalls?: SortOrder
  }

  export type VendorLicenseScalarRelationFilter = {
    is?: VendorLicenseWhereInput
    isNot?: VendorLicenseWhereInput
  }

  export type VendorInstallLicenseIdInstallIdCompoundUniqueInput = {
    licenseId: string
    installId: string
  }

  export type VendorInstallCountOrderByAggregateInput = {
    id?: SortOrder
    licenseId?: SortOrder
    installId?: SortOrder
    domain?: SortOrder
    operatorEmail?: SortOrder
    appVersion?: SortOrder
    tenantCount?: SortOrder
    lastSeenAt?: SortOrder
    createdAt?: SortOrder
  }

  export type VendorInstallAvgOrderByAggregateInput = {
    tenantCount?: SortOrder
  }

  export type VendorInstallMaxOrderByAggregateInput = {
    id?: SortOrder
    licenseId?: SortOrder
    installId?: SortOrder
    domain?: SortOrder
    operatorEmail?: SortOrder
    appVersion?: SortOrder
    tenantCount?: SortOrder
    lastSeenAt?: SortOrder
    createdAt?: SortOrder
  }

  export type VendorInstallMinOrderByAggregateInput = {
    id?: SortOrder
    licenseId?: SortOrder
    installId?: SortOrder
    domain?: SortOrder
    operatorEmail?: SortOrder
    appVersion?: SortOrder
    tenantCount?: SortOrder
    lastSeenAt?: SortOrder
    createdAt?: SortOrder
  }

  export type VendorInstallSumOrderByAggregateInput = {
    tenantCount?: SortOrder
  }

  export type StringFieldUpdateOperationsInput = {
    set?: string
  }

  export type BoolFieldUpdateOperationsInput = {
    set?: boolean
  }

  export type NullableDateTimeFieldUpdateOperationsInput = {
    set?: Date | string | null
  }

  export type NullableStringFieldUpdateOperationsInput = {
    set?: string | null
  }

  export type DateTimeFieldUpdateOperationsInput = {
    set?: Date | string
  }

  export type PlatformUserCreateNestedManyWithoutPlatformTenantInput = {
    create?: XOR<PlatformUserCreateWithoutPlatformTenantInput, PlatformUserUncheckedCreateWithoutPlatformTenantInput> | PlatformUserCreateWithoutPlatformTenantInput[] | PlatformUserUncheckedCreateWithoutPlatformTenantInput[]
    connectOrCreate?: PlatformUserCreateOrConnectWithoutPlatformTenantInput | PlatformUserCreateOrConnectWithoutPlatformTenantInput[]
    createMany?: PlatformUserCreateManyPlatformTenantInputEnvelope
    connect?: PlatformUserWhereUniqueInput | PlatformUserWhereUniqueInput[]
  }

  export type PlatformIntegrationConnectionCreateNestedManyWithoutPlatformTenantInput = {
    create?: XOR<PlatformIntegrationConnectionCreateWithoutPlatformTenantInput, PlatformIntegrationConnectionUncheckedCreateWithoutPlatformTenantInput> | PlatformIntegrationConnectionCreateWithoutPlatformTenantInput[] | PlatformIntegrationConnectionUncheckedCreateWithoutPlatformTenantInput[]
    connectOrCreate?: PlatformIntegrationConnectionCreateOrConnectWithoutPlatformTenantInput | PlatformIntegrationConnectionCreateOrConnectWithoutPlatformTenantInput[]
    createMany?: PlatformIntegrationConnectionCreateManyPlatformTenantInputEnvelope
    connect?: PlatformIntegrationConnectionWhereUniqueInput | PlatformIntegrationConnectionWhereUniqueInput[]
  }

  export type PlatformSsoConfigCreateNestedOneWithoutPlatformTenantInput = {
    create?: XOR<PlatformSsoConfigCreateWithoutPlatformTenantInput, PlatformSsoConfigUncheckedCreateWithoutPlatformTenantInput>
    connectOrCreate?: PlatformSsoConfigCreateOrConnectWithoutPlatformTenantInput
    connect?: PlatformSsoConfigWhereUniqueInput
  }

  export type PlatformDataResidencyCreateNestedOneWithoutPlatformTenantInput = {
    create?: XOR<PlatformDataResidencyCreateWithoutPlatformTenantInput, PlatformDataResidencyUncheckedCreateWithoutPlatformTenantInput>
    connectOrCreate?: PlatformDataResidencyCreateOrConnectWithoutPlatformTenantInput
    connect?: PlatformDataResidencyWhereUniqueInput
  }

  export type PlatformIpAllowlistCreateNestedManyWithoutPlatformTenantInput = {
    create?: XOR<PlatformIpAllowlistCreateWithoutPlatformTenantInput, PlatformIpAllowlistUncheckedCreateWithoutPlatformTenantInput> | PlatformIpAllowlistCreateWithoutPlatformTenantInput[] | PlatformIpAllowlistUncheckedCreateWithoutPlatformTenantInput[]
    connectOrCreate?: PlatformIpAllowlistCreateOrConnectWithoutPlatformTenantInput | PlatformIpAllowlistCreateOrConnectWithoutPlatformTenantInput[]
    createMany?: PlatformIpAllowlistCreateManyPlatformTenantInputEnvelope
    connect?: PlatformIpAllowlistWhereUniqueInput | PlatformIpAllowlistWhereUniqueInput[]
  }

  export type PlatformUserUncheckedCreateNestedManyWithoutPlatformTenantInput = {
    create?: XOR<PlatformUserCreateWithoutPlatformTenantInput, PlatformUserUncheckedCreateWithoutPlatformTenantInput> | PlatformUserCreateWithoutPlatformTenantInput[] | PlatformUserUncheckedCreateWithoutPlatformTenantInput[]
    connectOrCreate?: PlatformUserCreateOrConnectWithoutPlatformTenantInput | PlatformUserCreateOrConnectWithoutPlatformTenantInput[]
    createMany?: PlatformUserCreateManyPlatformTenantInputEnvelope
    connect?: PlatformUserWhereUniqueInput | PlatformUserWhereUniqueInput[]
  }

  export type PlatformIntegrationConnectionUncheckedCreateNestedManyWithoutPlatformTenantInput = {
    create?: XOR<PlatformIntegrationConnectionCreateWithoutPlatformTenantInput, PlatformIntegrationConnectionUncheckedCreateWithoutPlatformTenantInput> | PlatformIntegrationConnectionCreateWithoutPlatformTenantInput[] | PlatformIntegrationConnectionUncheckedCreateWithoutPlatformTenantInput[]
    connectOrCreate?: PlatformIntegrationConnectionCreateOrConnectWithoutPlatformTenantInput | PlatformIntegrationConnectionCreateOrConnectWithoutPlatformTenantInput[]
    createMany?: PlatformIntegrationConnectionCreateManyPlatformTenantInputEnvelope
    connect?: PlatformIntegrationConnectionWhereUniqueInput | PlatformIntegrationConnectionWhereUniqueInput[]
  }

  export type PlatformSsoConfigUncheckedCreateNestedOneWithoutPlatformTenantInput = {
    create?: XOR<PlatformSsoConfigCreateWithoutPlatformTenantInput, PlatformSsoConfigUncheckedCreateWithoutPlatformTenantInput>
    connectOrCreate?: PlatformSsoConfigCreateOrConnectWithoutPlatformTenantInput
    connect?: PlatformSsoConfigWhereUniqueInput
  }

  export type PlatformDataResidencyUncheckedCreateNestedOneWithoutPlatformTenantInput = {
    create?: XOR<PlatformDataResidencyCreateWithoutPlatformTenantInput, PlatformDataResidencyUncheckedCreateWithoutPlatformTenantInput>
    connectOrCreate?: PlatformDataResidencyCreateOrConnectWithoutPlatformTenantInput
    connect?: PlatformDataResidencyWhereUniqueInput
  }

  export type PlatformIpAllowlistUncheckedCreateNestedManyWithoutPlatformTenantInput = {
    create?: XOR<PlatformIpAllowlistCreateWithoutPlatformTenantInput, PlatformIpAllowlistUncheckedCreateWithoutPlatformTenantInput> | PlatformIpAllowlistCreateWithoutPlatformTenantInput[] | PlatformIpAllowlistUncheckedCreateWithoutPlatformTenantInput[]
    connectOrCreate?: PlatformIpAllowlistCreateOrConnectWithoutPlatformTenantInput | PlatformIpAllowlistCreateOrConnectWithoutPlatformTenantInput[]
    createMany?: PlatformIpAllowlistCreateManyPlatformTenantInputEnvelope
    connect?: PlatformIpAllowlistWhereUniqueInput | PlatformIpAllowlistWhereUniqueInput[]
  }

  export type PlatformUserUpdateManyWithoutPlatformTenantNestedInput = {
    create?: XOR<PlatformUserCreateWithoutPlatformTenantInput, PlatformUserUncheckedCreateWithoutPlatformTenantInput> | PlatformUserCreateWithoutPlatformTenantInput[] | PlatformUserUncheckedCreateWithoutPlatformTenantInput[]
    connectOrCreate?: PlatformUserCreateOrConnectWithoutPlatformTenantInput | PlatformUserCreateOrConnectWithoutPlatformTenantInput[]
    upsert?: PlatformUserUpsertWithWhereUniqueWithoutPlatformTenantInput | PlatformUserUpsertWithWhereUniqueWithoutPlatformTenantInput[]
    createMany?: PlatformUserCreateManyPlatformTenantInputEnvelope
    set?: PlatformUserWhereUniqueInput | PlatformUserWhereUniqueInput[]
    disconnect?: PlatformUserWhereUniqueInput | PlatformUserWhereUniqueInput[]
    delete?: PlatformUserWhereUniqueInput | PlatformUserWhereUniqueInput[]
    connect?: PlatformUserWhereUniqueInput | PlatformUserWhereUniqueInput[]
    update?: PlatformUserUpdateWithWhereUniqueWithoutPlatformTenantInput | PlatformUserUpdateWithWhereUniqueWithoutPlatformTenantInput[]
    updateMany?: PlatformUserUpdateManyWithWhereWithoutPlatformTenantInput | PlatformUserUpdateManyWithWhereWithoutPlatformTenantInput[]
    deleteMany?: PlatformUserScalarWhereInput | PlatformUserScalarWhereInput[]
  }

  export type PlatformIntegrationConnectionUpdateManyWithoutPlatformTenantNestedInput = {
    create?: XOR<PlatformIntegrationConnectionCreateWithoutPlatformTenantInput, PlatformIntegrationConnectionUncheckedCreateWithoutPlatformTenantInput> | PlatformIntegrationConnectionCreateWithoutPlatformTenantInput[] | PlatformIntegrationConnectionUncheckedCreateWithoutPlatformTenantInput[]
    connectOrCreate?: PlatformIntegrationConnectionCreateOrConnectWithoutPlatformTenantInput | PlatformIntegrationConnectionCreateOrConnectWithoutPlatformTenantInput[]
    upsert?: PlatformIntegrationConnectionUpsertWithWhereUniqueWithoutPlatformTenantInput | PlatformIntegrationConnectionUpsertWithWhereUniqueWithoutPlatformTenantInput[]
    createMany?: PlatformIntegrationConnectionCreateManyPlatformTenantInputEnvelope
    set?: PlatformIntegrationConnectionWhereUniqueInput | PlatformIntegrationConnectionWhereUniqueInput[]
    disconnect?: PlatformIntegrationConnectionWhereUniqueInput | PlatformIntegrationConnectionWhereUniqueInput[]
    delete?: PlatformIntegrationConnectionWhereUniqueInput | PlatformIntegrationConnectionWhereUniqueInput[]
    connect?: PlatformIntegrationConnectionWhereUniqueInput | PlatformIntegrationConnectionWhereUniqueInput[]
    update?: PlatformIntegrationConnectionUpdateWithWhereUniqueWithoutPlatformTenantInput | PlatformIntegrationConnectionUpdateWithWhereUniqueWithoutPlatformTenantInput[]
    updateMany?: PlatformIntegrationConnectionUpdateManyWithWhereWithoutPlatformTenantInput | PlatformIntegrationConnectionUpdateManyWithWhereWithoutPlatformTenantInput[]
    deleteMany?: PlatformIntegrationConnectionScalarWhereInput | PlatformIntegrationConnectionScalarWhereInput[]
  }

  export type PlatformSsoConfigUpdateOneWithoutPlatformTenantNestedInput = {
    create?: XOR<PlatformSsoConfigCreateWithoutPlatformTenantInput, PlatformSsoConfigUncheckedCreateWithoutPlatformTenantInput>
    connectOrCreate?: PlatformSsoConfigCreateOrConnectWithoutPlatformTenantInput
    upsert?: PlatformSsoConfigUpsertWithoutPlatformTenantInput
    disconnect?: PlatformSsoConfigWhereInput | boolean
    delete?: PlatformSsoConfigWhereInput | boolean
    connect?: PlatformSsoConfigWhereUniqueInput
    update?: XOR<XOR<PlatformSsoConfigUpdateToOneWithWhereWithoutPlatformTenantInput, PlatformSsoConfigUpdateWithoutPlatformTenantInput>, PlatformSsoConfigUncheckedUpdateWithoutPlatformTenantInput>
  }

  export type PlatformDataResidencyUpdateOneWithoutPlatformTenantNestedInput = {
    create?: XOR<PlatformDataResidencyCreateWithoutPlatformTenantInput, PlatformDataResidencyUncheckedCreateWithoutPlatformTenantInput>
    connectOrCreate?: PlatformDataResidencyCreateOrConnectWithoutPlatformTenantInput
    upsert?: PlatformDataResidencyUpsertWithoutPlatformTenantInput
    disconnect?: PlatformDataResidencyWhereInput | boolean
    delete?: PlatformDataResidencyWhereInput | boolean
    connect?: PlatformDataResidencyWhereUniqueInput
    update?: XOR<XOR<PlatformDataResidencyUpdateToOneWithWhereWithoutPlatformTenantInput, PlatformDataResidencyUpdateWithoutPlatformTenantInput>, PlatformDataResidencyUncheckedUpdateWithoutPlatformTenantInput>
  }

  export type PlatformIpAllowlistUpdateManyWithoutPlatformTenantNestedInput = {
    create?: XOR<PlatformIpAllowlistCreateWithoutPlatformTenantInput, PlatformIpAllowlistUncheckedCreateWithoutPlatformTenantInput> | PlatformIpAllowlistCreateWithoutPlatformTenantInput[] | PlatformIpAllowlistUncheckedCreateWithoutPlatformTenantInput[]
    connectOrCreate?: PlatformIpAllowlistCreateOrConnectWithoutPlatformTenantInput | PlatformIpAllowlistCreateOrConnectWithoutPlatformTenantInput[]
    upsert?: PlatformIpAllowlistUpsertWithWhereUniqueWithoutPlatformTenantInput | PlatformIpAllowlistUpsertWithWhereUniqueWithoutPlatformTenantInput[]
    createMany?: PlatformIpAllowlistCreateManyPlatformTenantInputEnvelope
    set?: PlatformIpAllowlistWhereUniqueInput | PlatformIpAllowlistWhereUniqueInput[]
    disconnect?: PlatformIpAllowlistWhereUniqueInput | PlatformIpAllowlistWhereUniqueInput[]
    delete?: PlatformIpAllowlistWhereUniqueInput | PlatformIpAllowlistWhereUniqueInput[]
    connect?: PlatformIpAllowlistWhereUniqueInput | PlatformIpAllowlistWhereUniqueInput[]
    update?: PlatformIpAllowlistUpdateWithWhereUniqueWithoutPlatformTenantInput | PlatformIpAllowlistUpdateWithWhereUniqueWithoutPlatformTenantInput[]
    updateMany?: PlatformIpAllowlistUpdateManyWithWhereWithoutPlatformTenantInput | PlatformIpAllowlistUpdateManyWithWhereWithoutPlatformTenantInput[]
    deleteMany?: PlatformIpAllowlistScalarWhereInput | PlatformIpAllowlistScalarWhereInput[]
  }

  export type PlatformUserUncheckedUpdateManyWithoutPlatformTenantNestedInput = {
    create?: XOR<PlatformUserCreateWithoutPlatformTenantInput, PlatformUserUncheckedCreateWithoutPlatformTenantInput> | PlatformUserCreateWithoutPlatformTenantInput[] | PlatformUserUncheckedCreateWithoutPlatformTenantInput[]
    connectOrCreate?: PlatformUserCreateOrConnectWithoutPlatformTenantInput | PlatformUserCreateOrConnectWithoutPlatformTenantInput[]
    upsert?: PlatformUserUpsertWithWhereUniqueWithoutPlatformTenantInput | PlatformUserUpsertWithWhereUniqueWithoutPlatformTenantInput[]
    createMany?: PlatformUserCreateManyPlatformTenantInputEnvelope
    set?: PlatformUserWhereUniqueInput | PlatformUserWhereUniqueInput[]
    disconnect?: PlatformUserWhereUniqueInput | PlatformUserWhereUniqueInput[]
    delete?: PlatformUserWhereUniqueInput | PlatformUserWhereUniqueInput[]
    connect?: PlatformUserWhereUniqueInput | PlatformUserWhereUniqueInput[]
    update?: PlatformUserUpdateWithWhereUniqueWithoutPlatformTenantInput | PlatformUserUpdateWithWhereUniqueWithoutPlatformTenantInput[]
    updateMany?: PlatformUserUpdateManyWithWhereWithoutPlatformTenantInput | PlatformUserUpdateManyWithWhereWithoutPlatformTenantInput[]
    deleteMany?: PlatformUserScalarWhereInput | PlatformUserScalarWhereInput[]
  }

  export type PlatformIntegrationConnectionUncheckedUpdateManyWithoutPlatformTenantNestedInput = {
    create?: XOR<PlatformIntegrationConnectionCreateWithoutPlatformTenantInput, PlatformIntegrationConnectionUncheckedCreateWithoutPlatformTenantInput> | PlatformIntegrationConnectionCreateWithoutPlatformTenantInput[] | PlatformIntegrationConnectionUncheckedCreateWithoutPlatformTenantInput[]
    connectOrCreate?: PlatformIntegrationConnectionCreateOrConnectWithoutPlatformTenantInput | PlatformIntegrationConnectionCreateOrConnectWithoutPlatformTenantInput[]
    upsert?: PlatformIntegrationConnectionUpsertWithWhereUniqueWithoutPlatformTenantInput | PlatformIntegrationConnectionUpsertWithWhereUniqueWithoutPlatformTenantInput[]
    createMany?: PlatformIntegrationConnectionCreateManyPlatformTenantInputEnvelope
    set?: PlatformIntegrationConnectionWhereUniqueInput | PlatformIntegrationConnectionWhereUniqueInput[]
    disconnect?: PlatformIntegrationConnectionWhereUniqueInput | PlatformIntegrationConnectionWhereUniqueInput[]
    delete?: PlatformIntegrationConnectionWhereUniqueInput | PlatformIntegrationConnectionWhereUniqueInput[]
    connect?: PlatformIntegrationConnectionWhereUniqueInput | PlatformIntegrationConnectionWhereUniqueInput[]
    update?: PlatformIntegrationConnectionUpdateWithWhereUniqueWithoutPlatformTenantInput | PlatformIntegrationConnectionUpdateWithWhereUniqueWithoutPlatformTenantInput[]
    updateMany?: PlatformIntegrationConnectionUpdateManyWithWhereWithoutPlatformTenantInput | PlatformIntegrationConnectionUpdateManyWithWhereWithoutPlatformTenantInput[]
    deleteMany?: PlatformIntegrationConnectionScalarWhereInput | PlatformIntegrationConnectionScalarWhereInput[]
  }

  export type PlatformSsoConfigUncheckedUpdateOneWithoutPlatformTenantNestedInput = {
    create?: XOR<PlatformSsoConfigCreateWithoutPlatformTenantInput, PlatformSsoConfigUncheckedCreateWithoutPlatformTenantInput>
    connectOrCreate?: PlatformSsoConfigCreateOrConnectWithoutPlatformTenantInput
    upsert?: PlatformSsoConfigUpsertWithoutPlatformTenantInput
    disconnect?: PlatformSsoConfigWhereInput | boolean
    delete?: PlatformSsoConfigWhereInput | boolean
    connect?: PlatformSsoConfigWhereUniqueInput
    update?: XOR<XOR<PlatformSsoConfigUpdateToOneWithWhereWithoutPlatformTenantInput, PlatformSsoConfigUpdateWithoutPlatformTenantInput>, PlatformSsoConfigUncheckedUpdateWithoutPlatformTenantInput>
  }

  export type PlatformDataResidencyUncheckedUpdateOneWithoutPlatformTenantNestedInput = {
    create?: XOR<PlatformDataResidencyCreateWithoutPlatformTenantInput, PlatformDataResidencyUncheckedCreateWithoutPlatformTenantInput>
    connectOrCreate?: PlatformDataResidencyCreateOrConnectWithoutPlatformTenantInput
    upsert?: PlatformDataResidencyUpsertWithoutPlatformTenantInput
    disconnect?: PlatformDataResidencyWhereInput | boolean
    delete?: PlatformDataResidencyWhereInput | boolean
    connect?: PlatformDataResidencyWhereUniqueInput
    update?: XOR<XOR<PlatformDataResidencyUpdateToOneWithWhereWithoutPlatformTenantInput, PlatformDataResidencyUpdateWithoutPlatformTenantInput>, PlatformDataResidencyUncheckedUpdateWithoutPlatformTenantInput>
  }

  export type PlatformIpAllowlistUncheckedUpdateManyWithoutPlatformTenantNestedInput = {
    create?: XOR<PlatformIpAllowlistCreateWithoutPlatformTenantInput, PlatformIpAllowlistUncheckedCreateWithoutPlatformTenantInput> | PlatformIpAllowlistCreateWithoutPlatformTenantInput[] | PlatformIpAllowlistUncheckedCreateWithoutPlatformTenantInput[]
    connectOrCreate?: PlatformIpAllowlistCreateOrConnectWithoutPlatformTenantInput | PlatformIpAllowlistCreateOrConnectWithoutPlatformTenantInput[]
    upsert?: PlatformIpAllowlistUpsertWithWhereUniqueWithoutPlatformTenantInput | PlatformIpAllowlistUpsertWithWhereUniqueWithoutPlatformTenantInput[]
    createMany?: PlatformIpAllowlistCreateManyPlatformTenantInputEnvelope
    set?: PlatformIpAllowlistWhereUniqueInput | PlatformIpAllowlistWhereUniqueInput[]
    disconnect?: PlatformIpAllowlistWhereUniqueInput | PlatformIpAllowlistWhereUniqueInput[]
    delete?: PlatformIpAllowlistWhereUniqueInput | PlatformIpAllowlistWhereUniqueInput[]
    connect?: PlatformIpAllowlistWhereUniqueInput | PlatformIpAllowlistWhereUniqueInput[]
    update?: PlatformIpAllowlistUpdateWithWhereUniqueWithoutPlatformTenantInput | PlatformIpAllowlistUpdateWithWhereUniqueWithoutPlatformTenantInput[]
    updateMany?: PlatformIpAllowlistUpdateManyWithWhereWithoutPlatformTenantInput | PlatformIpAllowlistUpdateManyWithWhereWithoutPlatformTenantInput[]
    deleteMany?: PlatformIpAllowlistScalarWhereInput | PlatformIpAllowlistScalarWhereInput[]
  }

  export type PlatformTenantCreateNestedOneWithoutIntegrationsInput = {
    create?: XOR<PlatformTenantCreateWithoutIntegrationsInput, PlatformTenantUncheckedCreateWithoutIntegrationsInput>
    connectOrCreate?: PlatformTenantCreateOrConnectWithoutIntegrationsInput
    connect?: PlatformTenantWhereUniqueInput
  }

  export type PlatformTenantUpdateOneRequiredWithoutIntegrationsNestedInput = {
    create?: XOR<PlatformTenantCreateWithoutIntegrationsInput, PlatformTenantUncheckedCreateWithoutIntegrationsInput>
    connectOrCreate?: PlatformTenantCreateOrConnectWithoutIntegrationsInput
    upsert?: PlatformTenantUpsertWithoutIntegrationsInput
    connect?: PlatformTenantWhereUniqueInput
    update?: XOR<XOR<PlatformTenantUpdateToOneWithWhereWithoutIntegrationsInput, PlatformTenantUpdateWithoutIntegrationsInput>, PlatformTenantUncheckedUpdateWithoutIntegrationsInput>
  }

  export type PlatformTenantCreateNestedOneWithoutSsoConfigInput = {
    create?: XOR<PlatformTenantCreateWithoutSsoConfigInput, PlatformTenantUncheckedCreateWithoutSsoConfigInput>
    connectOrCreate?: PlatformTenantCreateOrConnectWithoutSsoConfigInput
    connect?: PlatformTenantWhereUniqueInput
  }

  export type PlatformTenantUpdateOneRequiredWithoutSsoConfigNestedInput = {
    create?: XOR<PlatformTenantCreateWithoutSsoConfigInput, PlatformTenantUncheckedCreateWithoutSsoConfigInput>
    connectOrCreate?: PlatformTenantCreateOrConnectWithoutSsoConfigInput
    upsert?: PlatformTenantUpsertWithoutSsoConfigInput
    connect?: PlatformTenantWhereUniqueInput
    update?: XOR<XOR<PlatformTenantUpdateToOneWithWhereWithoutSsoConfigInput, PlatformTenantUpdateWithoutSsoConfigInput>, PlatformTenantUncheckedUpdateWithoutSsoConfigInput>
  }

  export type PlatformTenantCreateNestedOneWithoutDataResidencyInput = {
    create?: XOR<PlatformTenantCreateWithoutDataResidencyInput, PlatformTenantUncheckedCreateWithoutDataResidencyInput>
    connectOrCreate?: PlatformTenantCreateOrConnectWithoutDataResidencyInput
    connect?: PlatformTenantWhereUniqueInput
  }

  export type PlatformTenantUpdateOneRequiredWithoutDataResidencyNestedInput = {
    create?: XOR<PlatformTenantCreateWithoutDataResidencyInput, PlatformTenantUncheckedCreateWithoutDataResidencyInput>
    connectOrCreate?: PlatformTenantCreateOrConnectWithoutDataResidencyInput
    upsert?: PlatformTenantUpsertWithoutDataResidencyInput
    connect?: PlatformTenantWhereUniqueInput
    update?: XOR<XOR<PlatformTenantUpdateToOneWithWhereWithoutDataResidencyInput, PlatformTenantUpdateWithoutDataResidencyInput>, PlatformTenantUncheckedUpdateWithoutDataResidencyInput>
  }

  export type PlatformTenantCreateNestedOneWithoutUsersInput = {
    create?: XOR<PlatformTenantCreateWithoutUsersInput, PlatformTenantUncheckedCreateWithoutUsersInput>
    connectOrCreate?: PlatformTenantCreateOrConnectWithoutUsersInput
    connect?: PlatformTenantWhereUniqueInput
  }

  export type PlatformUserSessionCreateNestedManyWithoutUserInput = {
    create?: XOR<PlatformUserSessionCreateWithoutUserInput, PlatformUserSessionUncheckedCreateWithoutUserInput> | PlatformUserSessionCreateWithoutUserInput[] | PlatformUserSessionUncheckedCreateWithoutUserInput[]
    connectOrCreate?: PlatformUserSessionCreateOrConnectWithoutUserInput | PlatformUserSessionCreateOrConnectWithoutUserInput[]
    createMany?: PlatformUserSessionCreateManyUserInputEnvelope
    connect?: PlatformUserSessionWhereUniqueInput | PlatformUserSessionWhereUniqueInput[]
  }

  export type PlatformUserSessionUncheckedCreateNestedManyWithoutUserInput = {
    create?: XOR<PlatformUserSessionCreateWithoutUserInput, PlatformUserSessionUncheckedCreateWithoutUserInput> | PlatformUserSessionCreateWithoutUserInput[] | PlatformUserSessionUncheckedCreateWithoutUserInput[]
    connectOrCreate?: PlatformUserSessionCreateOrConnectWithoutUserInput | PlatformUserSessionCreateOrConnectWithoutUserInput[]
    createMany?: PlatformUserSessionCreateManyUserInputEnvelope
    connect?: PlatformUserSessionWhereUniqueInput | PlatformUserSessionWhereUniqueInput[]
  }

  export type IntFieldUpdateOperationsInput = {
    set?: number
    increment?: number
    decrement?: number
    multiply?: number
    divide?: number
  }

  export type PlatformTenantUpdateOneWithoutUsersNestedInput = {
    create?: XOR<PlatformTenantCreateWithoutUsersInput, PlatformTenantUncheckedCreateWithoutUsersInput>
    connectOrCreate?: PlatformTenantCreateOrConnectWithoutUsersInput
    upsert?: PlatformTenantUpsertWithoutUsersInput
    disconnect?: PlatformTenantWhereInput | boolean
    delete?: PlatformTenantWhereInput | boolean
    connect?: PlatformTenantWhereUniqueInput
    update?: XOR<XOR<PlatformTenantUpdateToOneWithWhereWithoutUsersInput, PlatformTenantUpdateWithoutUsersInput>, PlatformTenantUncheckedUpdateWithoutUsersInput>
  }

  export type PlatformUserSessionUpdateManyWithoutUserNestedInput = {
    create?: XOR<PlatformUserSessionCreateWithoutUserInput, PlatformUserSessionUncheckedCreateWithoutUserInput> | PlatformUserSessionCreateWithoutUserInput[] | PlatformUserSessionUncheckedCreateWithoutUserInput[]
    connectOrCreate?: PlatformUserSessionCreateOrConnectWithoutUserInput | PlatformUserSessionCreateOrConnectWithoutUserInput[]
    upsert?: PlatformUserSessionUpsertWithWhereUniqueWithoutUserInput | PlatformUserSessionUpsertWithWhereUniqueWithoutUserInput[]
    createMany?: PlatformUserSessionCreateManyUserInputEnvelope
    set?: PlatformUserSessionWhereUniqueInput | PlatformUserSessionWhereUniqueInput[]
    disconnect?: PlatformUserSessionWhereUniqueInput | PlatformUserSessionWhereUniqueInput[]
    delete?: PlatformUserSessionWhereUniqueInput | PlatformUserSessionWhereUniqueInput[]
    connect?: PlatformUserSessionWhereUniqueInput | PlatformUserSessionWhereUniqueInput[]
    update?: PlatformUserSessionUpdateWithWhereUniqueWithoutUserInput | PlatformUserSessionUpdateWithWhereUniqueWithoutUserInput[]
    updateMany?: PlatformUserSessionUpdateManyWithWhereWithoutUserInput | PlatformUserSessionUpdateManyWithWhereWithoutUserInput[]
    deleteMany?: PlatformUserSessionScalarWhereInput | PlatformUserSessionScalarWhereInput[]
  }

  export type PlatformUserSessionUncheckedUpdateManyWithoutUserNestedInput = {
    create?: XOR<PlatformUserSessionCreateWithoutUserInput, PlatformUserSessionUncheckedCreateWithoutUserInput> | PlatformUserSessionCreateWithoutUserInput[] | PlatformUserSessionUncheckedCreateWithoutUserInput[]
    connectOrCreate?: PlatformUserSessionCreateOrConnectWithoutUserInput | PlatformUserSessionCreateOrConnectWithoutUserInput[]
    upsert?: PlatformUserSessionUpsertWithWhereUniqueWithoutUserInput | PlatformUserSessionUpsertWithWhereUniqueWithoutUserInput[]
    createMany?: PlatformUserSessionCreateManyUserInputEnvelope
    set?: PlatformUserSessionWhereUniqueInput | PlatformUserSessionWhereUniqueInput[]
    disconnect?: PlatformUserSessionWhereUniqueInput | PlatformUserSessionWhereUniqueInput[]
    delete?: PlatformUserSessionWhereUniqueInput | PlatformUserSessionWhereUniqueInput[]
    connect?: PlatformUserSessionWhereUniqueInput | PlatformUserSessionWhereUniqueInput[]
    update?: PlatformUserSessionUpdateWithWhereUniqueWithoutUserInput | PlatformUserSessionUpdateWithWhereUniqueWithoutUserInput[]
    updateMany?: PlatformUserSessionUpdateManyWithWhereWithoutUserInput | PlatformUserSessionUpdateManyWithWhereWithoutUserInput[]
    deleteMany?: PlatformUserSessionScalarWhereInput | PlatformUserSessionScalarWhereInput[]
  }

  export type PlatformUserCreateNestedOneWithoutSessionsInput = {
    create?: XOR<PlatformUserCreateWithoutSessionsInput, PlatformUserUncheckedCreateWithoutSessionsInput>
    connectOrCreate?: PlatformUserCreateOrConnectWithoutSessionsInput
    connect?: PlatformUserWhereUniqueInput
  }

  export type PlatformUserUpdateOneRequiredWithoutSessionsNestedInput = {
    create?: XOR<PlatformUserCreateWithoutSessionsInput, PlatformUserUncheckedCreateWithoutSessionsInput>
    connectOrCreate?: PlatformUserCreateOrConnectWithoutSessionsInput
    upsert?: PlatformUserUpsertWithoutSessionsInput
    connect?: PlatformUserWhereUniqueInput
    update?: XOR<XOR<PlatformUserUpdateToOneWithWhereWithoutSessionsInput, PlatformUserUpdateWithoutSessionsInput>, PlatformUserUncheckedUpdateWithoutSessionsInput>
  }

  export type PlatformTenantCreateNestedOneWithoutIpAllowlistInput = {
    create?: XOR<PlatformTenantCreateWithoutIpAllowlistInput, PlatformTenantUncheckedCreateWithoutIpAllowlistInput>
    connectOrCreate?: PlatformTenantCreateOrConnectWithoutIpAllowlistInput
    connect?: PlatformTenantWhereUniqueInput
  }

  export type PlatformTenantUpdateOneRequiredWithoutIpAllowlistNestedInput = {
    create?: XOR<PlatformTenantCreateWithoutIpAllowlistInput, PlatformTenantUncheckedCreateWithoutIpAllowlistInput>
    connectOrCreate?: PlatformTenantCreateOrConnectWithoutIpAllowlistInput
    upsert?: PlatformTenantUpsertWithoutIpAllowlistInput
    connect?: PlatformTenantWhereUniqueInput
    update?: XOR<XOR<PlatformTenantUpdateToOneWithWhereWithoutIpAllowlistInput, PlatformTenantUpdateWithoutIpAllowlistInput>, PlatformTenantUncheckedUpdateWithoutIpAllowlistInput>
  }

  export type VendorInstallCreateNestedManyWithoutLicenseInput = {
    create?: XOR<VendorInstallCreateWithoutLicenseInput, VendorInstallUncheckedCreateWithoutLicenseInput> | VendorInstallCreateWithoutLicenseInput[] | VendorInstallUncheckedCreateWithoutLicenseInput[]
    connectOrCreate?: VendorInstallCreateOrConnectWithoutLicenseInput | VendorInstallCreateOrConnectWithoutLicenseInput[]
    createMany?: VendorInstallCreateManyLicenseInputEnvelope
    connect?: VendorInstallWhereUniqueInput | VendorInstallWhereUniqueInput[]
  }

  export type VendorInstallUncheckedCreateNestedManyWithoutLicenseInput = {
    create?: XOR<VendorInstallCreateWithoutLicenseInput, VendorInstallUncheckedCreateWithoutLicenseInput> | VendorInstallCreateWithoutLicenseInput[] | VendorInstallUncheckedCreateWithoutLicenseInput[]
    connectOrCreate?: VendorInstallCreateOrConnectWithoutLicenseInput | VendorInstallCreateOrConnectWithoutLicenseInput[]
    createMany?: VendorInstallCreateManyLicenseInputEnvelope
    connect?: VendorInstallWhereUniqueInput | VendorInstallWhereUniqueInput[]
  }

  export type VendorInstallUpdateManyWithoutLicenseNestedInput = {
    create?: XOR<VendorInstallCreateWithoutLicenseInput, VendorInstallUncheckedCreateWithoutLicenseInput> | VendorInstallCreateWithoutLicenseInput[] | VendorInstallUncheckedCreateWithoutLicenseInput[]
    connectOrCreate?: VendorInstallCreateOrConnectWithoutLicenseInput | VendorInstallCreateOrConnectWithoutLicenseInput[]
    upsert?: VendorInstallUpsertWithWhereUniqueWithoutLicenseInput | VendorInstallUpsertWithWhereUniqueWithoutLicenseInput[]
    createMany?: VendorInstallCreateManyLicenseInputEnvelope
    set?: VendorInstallWhereUniqueInput | VendorInstallWhereUniqueInput[]
    disconnect?: VendorInstallWhereUniqueInput | VendorInstallWhereUniqueInput[]
    delete?: VendorInstallWhereUniqueInput | VendorInstallWhereUniqueInput[]
    connect?: VendorInstallWhereUniqueInput | VendorInstallWhereUniqueInput[]
    update?: VendorInstallUpdateWithWhereUniqueWithoutLicenseInput | VendorInstallUpdateWithWhereUniqueWithoutLicenseInput[]
    updateMany?: VendorInstallUpdateManyWithWhereWithoutLicenseInput | VendorInstallUpdateManyWithWhereWithoutLicenseInput[]
    deleteMany?: VendorInstallScalarWhereInput | VendorInstallScalarWhereInput[]
  }

  export type VendorInstallUncheckedUpdateManyWithoutLicenseNestedInput = {
    create?: XOR<VendorInstallCreateWithoutLicenseInput, VendorInstallUncheckedCreateWithoutLicenseInput> | VendorInstallCreateWithoutLicenseInput[] | VendorInstallUncheckedCreateWithoutLicenseInput[]
    connectOrCreate?: VendorInstallCreateOrConnectWithoutLicenseInput | VendorInstallCreateOrConnectWithoutLicenseInput[]
    upsert?: VendorInstallUpsertWithWhereUniqueWithoutLicenseInput | VendorInstallUpsertWithWhereUniqueWithoutLicenseInput[]
    createMany?: VendorInstallCreateManyLicenseInputEnvelope
    set?: VendorInstallWhereUniqueInput | VendorInstallWhereUniqueInput[]
    disconnect?: VendorInstallWhereUniqueInput | VendorInstallWhereUniqueInput[]
    delete?: VendorInstallWhereUniqueInput | VendorInstallWhereUniqueInput[]
    connect?: VendorInstallWhereUniqueInput | VendorInstallWhereUniqueInput[]
    update?: VendorInstallUpdateWithWhereUniqueWithoutLicenseInput | VendorInstallUpdateWithWhereUniqueWithoutLicenseInput[]
    updateMany?: VendorInstallUpdateManyWithWhereWithoutLicenseInput | VendorInstallUpdateManyWithWhereWithoutLicenseInput[]
    deleteMany?: VendorInstallScalarWhereInput | VendorInstallScalarWhereInput[]
  }

  export type VendorLicenseCreateNestedOneWithoutInstallsInput = {
    create?: XOR<VendorLicenseCreateWithoutInstallsInput, VendorLicenseUncheckedCreateWithoutInstallsInput>
    connectOrCreate?: VendorLicenseCreateOrConnectWithoutInstallsInput
    connect?: VendorLicenseWhereUniqueInput
  }

  export type VendorLicenseUpdateOneRequiredWithoutInstallsNestedInput = {
    create?: XOR<VendorLicenseCreateWithoutInstallsInput, VendorLicenseUncheckedCreateWithoutInstallsInput>
    connectOrCreate?: VendorLicenseCreateOrConnectWithoutInstallsInput
    upsert?: VendorLicenseUpsertWithoutInstallsInput
    connect?: VendorLicenseWhereUniqueInput
    update?: XOR<XOR<VendorLicenseUpdateToOneWithWhereWithoutInstallsInput, VendorLicenseUpdateWithoutInstallsInput>, VendorLicenseUncheckedUpdateWithoutInstallsInput>
  }

  export type NestedStringFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel>
    in?: string[]
    notIn?: string[]
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    not?: NestedStringFilter<$PrismaModel> | string
  }

  export type NestedBoolFilter<$PrismaModel = never> = {
    equals?: boolean | BooleanFieldRefInput<$PrismaModel>
    not?: NestedBoolFilter<$PrismaModel> | boolean
  }

  export type NestedDateTimeNullableFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel> | null
    in?: Date[] | string[] | null
    notIn?: Date[] | string[] | null
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeNullableFilter<$PrismaModel> | Date | string | null
  }

  export type NestedStringNullableFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel> | null
    in?: string[] | null
    notIn?: string[] | null
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    not?: NestedStringNullableFilter<$PrismaModel> | string | null
  }

  export type NestedDateTimeFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    in?: Date[] | string[]
    notIn?: Date[] | string[]
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeFilter<$PrismaModel> | Date | string
  }

  export type NestedStringWithAggregatesFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel>
    in?: string[]
    notIn?: string[]
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    not?: NestedStringWithAggregatesFilter<$PrismaModel> | string
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedStringFilter<$PrismaModel>
    _max?: NestedStringFilter<$PrismaModel>
  }

  export type NestedIntFilter<$PrismaModel = never> = {
    equals?: number | IntFieldRefInput<$PrismaModel>
    in?: number[]
    notIn?: number[]
    lt?: number | IntFieldRefInput<$PrismaModel>
    lte?: number | IntFieldRefInput<$PrismaModel>
    gt?: number | IntFieldRefInput<$PrismaModel>
    gte?: number | IntFieldRefInput<$PrismaModel>
    not?: NestedIntFilter<$PrismaModel> | number
  }

  export type NestedBoolWithAggregatesFilter<$PrismaModel = never> = {
    equals?: boolean | BooleanFieldRefInput<$PrismaModel>
    not?: NestedBoolWithAggregatesFilter<$PrismaModel> | boolean
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedBoolFilter<$PrismaModel>
    _max?: NestedBoolFilter<$PrismaModel>
  }

  export type NestedDateTimeNullableWithAggregatesFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel> | null
    in?: Date[] | string[] | null
    notIn?: Date[] | string[] | null
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeNullableWithAggregatesFilter<$PrismaModel> | Date | string | null
    _count?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedDateTimeNullableFilter<$PrismaModel>
    _max?: NestedDateTimeNullableFilter<$PrismaModel>
  }

  export type NestedIntNullableFilter<$PrismaModel = never> = {
    equals?: number | IntFieldRefInput<$PrismaModel> | null
    in?: number[] | null
    notIn?: number[] | null
    lt?: number | IntFieldRefInput<$PrismaModel>
    lte?: number | IntFieldRefInput<$PrismaModel>
    gt?: number | IntFieldRefInput<$PrismaModel>
    gte?: number | IntFieldRefInput<$PrismaModel>
    not?: NestedIntNullableFilter<$PrismaModel> | number | null
  }

  export type NestedStringNullableWithAggregatesFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel> | null
    in?: string[] | null
    notIn?: string[] | null
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    not?: NestedStringNullableWithAggregatesFilter<$PrismaModel> | string | null
    _count?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedStringNullableFilter<$PrismaModel>
    _max?: NestedStringNullableFilter<$PrismaModel>
  }

  export type NestedDateTimeWithAggregatesFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    in?: Date[] | string[]
    notIn?: Date[] | string[]
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeWithAggregatesFilter<$PrismaModel> | Date | string
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedDateTimeFilter<$PrismaModel>
    _max?: NestedDateTimeFilter<$PrismaModel>
  }

  export type NestedIntWithAggregatesFilter<$PrismaModel = never> = {
    equals?: number | IntFieldRefInput<$PrismaModel>
    in?: number[]
    notIn?: number[]
    lt?: number | IntFieldRefInput<$PrismaModel>
    lte?: number | IntFieldRefInput<$PrismaModel>
    gt?: number | IntFieldRefInput<$PrismaModel>
    gte?: number | IntFieldRefInput<$PrismaModel>
    not?: NestedIntWithAggregatesFilter<$PrismaModel> | number
    _count?: NestedIntFilter<$PrismaModel>
    _avg?: NestedFloatFilter<$PrismaModel>
    _sum?: NestedIntFilter<$PrismaModel>
    _min?: NestedIntFilter<$PrismaModel>
    _max?: NestedIntFilter<$PrismaModel>
  }

  export type NestedFloatFilter<$PrismaModel = never> = {
    equals?: number | FloatFieldRefInput<$PrismaModel>
    in?: number[]
    notIn?: number[]
    lt?: number | FloatFieldRefInput<$PrismaModel>
    lte?: number | FloatFieldRefInput<$PrismaModel>
    gt?: number | FloatFieldRefInput<$PrismaModel>
    gte?: number | FloatFieldRefInput<$PrismaModel>
    not?: NestedFloatFilter<$PrismaModel> | number
  }

  export type PlatformUserCreateWithoutPlatformTenantInput = {
    id?: string
    email: string
    passwordHash: string
    name: string
    atsUserId?: string | null
    hrmsAuthUserId?: string | null
    role?: string
    isActive?: boolean
    mustChangePassword?: boolean
    inviteToken?: string | null
    inviteTokenExpiry?: Date | string | null
    tokenVersion?: number
    lastLoginAt?: Date | string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    sessions?: PlatformUserSessionCreateNestedManyWithoutUserInput
  }

  export type PlatformUserUncheckedCreateWithoutPlatformTenantInput = {
    id?: string
    email: string
    passwordHash: string
    name: string
    atsUserId?: string | null
    hrmsAuthUserId?: string | null
    role?: string
    isActive?: boolean
    mustChangePassword?: boolean
    inviteToken?: string | null
    inviteTokenExpiry?: Date | string | null
    tokenVersion?: number
    lastLoginAt?: Date | string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    sessions?: PlatformUserSessionUncheckedCreateNestedManyWithoutUserInput
  }

  export type PlatformUserCreateOrConnectWithoutPlatformTenantInput = {
    where: PlatformUserWhereUniqueInput
    create: XOR<PlatformUserCreateWithoutPlatformTenantInput, PlatformUserUncheckedCreateWithoutPlatformTenantInput>
  }

  export type PlatformUserCreateManyPlatformTenantInputEnvelope = {
    data: PlatformUserCreateManyPlatformTenantInput | PlatformUserCreateManyPlatformTenantInput[]
  }

  export type PlatformIntegrationConnectionCreateWithoutPlatformTenantInput = {
    id?: string
    provider: string
    app: string
    status?: string
    enabled?: boolean
    hasToken?: boolean
    externalId?: string | null
    lastSyncedAt?: Date | string | null
    lastError?: string | null
    metadataJson?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type PlatformIntegrationConnectionUncheckedCreateWithoutPlatformTenantInput = {
    id?: string
    provider: string
    app: string
    status?: string
    enabled?: boolean
    hasToken?: boolean
    externalId?: string | null
    lastSyncedAt?: Date | string | null
    lastError?: string | null
    metadataJson?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type PlatformIntegrationConnectionCreateOrConnectWithoutPlatformTenantInput = {
    where: PlatformIntegrationConnectionWhereUniqueInput
    create: XOR<PlatformIntegrationConnectionCreateWithoutPlatformTenantInput, PlatformIntegrationConnectionUncheckedCreateWithoutPlatformTenantInput>
  }

  export type PlatformIntegrationConnectionCreateManyPlatformTenantInputEnvelope = {
    data: PlatformIntegrationConnectionCreateManyPlatformTenantInput | PlatformIntegrationConnectionCreateManyPlatformTenantInput[]
  }

  export type PlatformSsoConfigCreateWithoutPlatformTenantInput = {
    id?: string
    provider?: string
    enabled?: boolean
    autoProvision?: boolean
    domain?: string | null
    enforceSso?: boolean
    metadataJson?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type PlatformSsoConfigUncheckedCreateWithoutPlatformTenantInput = {
    id?: string
    provider?: string
    enabled?: boolean
    autoProvision?: boolean
    domain?: string | null
    enforceSso?: boolean
    metadataJson?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type PlatformSsoConfigCreateOrConnectWithoutPlatformTenantInput = {
    where: PlatformSsoConfigWhereUniqueInput
    create: XOR<PlatformSsoConfigCreateWithoutPlatformTenantInput, PlatformSsoConfigUncheckedCreateWithoutPlatformTenantInput>
  }

  export type PlatformDataResidencyCreateWithoutPlatformTenantInput = {
    id?: string
    primaryRegion?: string
    backupRegion?: string | null
    complianceJson?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type PlatformDataResidencyUncheckedCreateWithoutPlatformTenantInput = {
    id?: string
    primaryRegion?: string
    backupRegion?: string | null
    complianceJson?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type PlatformDataResidencyCreateOrConnectWithoutPlatformTenantInput = {
    where: PlatformDataResidencyWhereUniqueInput
    create: XOR<PlatformDataResidencyCreateWithoutPlatformTenantInput, PlatformDataResidencyUncheckedCreateWithoutPlatformTenantInput>
  }

  export type PlatformIpAllowlistCreateWithoutPlatformTenantInput = {
    id?: string
    cidr: string
    label?: string | null
    createdBy?: string | null
    createdAt?: Date | string
  }

  export type PlatformIpAllowlistUncheckedCreateWithoutPlatformTenantInput = {
    id?: string
    cidr: string
    label?: string | null
    createdBy?: string | null
    createdAt?: Date | string
  }

  export type PlatformIpAllowlistCreateOrConnectWithoutPlatformTenantInput = {
    where: PlatformIpAllowlistWhereUniqueInput
    create: XOR<PlatformIpAllowlistCreateWithoutPlatformTenantInput, PlatformIpAllowlistUncheckedCreateWithoutPlatformTenantInput>
  }

  export type PlatformIpAllowlistCreateManyPlatformTenantInputEnvelope = {
    data: PlatformIpAllowlistCreateManyPlatformTenantInput | PlatformIpAllowlistCreateManyPlatformTenantInput[]
  }

  export type PlatformUserUpsertWithWhereUniqueWithoutPlatformTenantInput = {
    where: PlatformUserWhereUniqueInput
    update: XOR<PlatformUserUpdateWithoutPlatformTenantInput, PlatformUserUncheckedUpdateWithoutPlatformTenantInput>
    create: XOR<PlatformUserCreateWithoutPlatformTenantInput, PlatformUserUncheckedCreateWithoutPlatformTenantInput>
  }

  export type PlatformUserUpdateWithWhereUniqueWithoutPlatformTenantInput = {
    where: PlatformUserWhereUniqueInput
    data: XOR<PlatformUserUpdateWithoutPlatformTenantInput, PlatformUserUncheckedUpdateWithoutPlatformTenantInput>
  }

  export type PlatformUserUpdateManyWithWhereWithoutPlatformTenantInput = {
    where: PlatformUserScalarWhereInput
    data: XOR<PlatformUserUpdateManyMutationInput, PlatformUserUncheckedUpdateManyWithoutPlatformTenantInput>
  }

  export type PlatformUserScalarWhereInput = {
    AND?: PlatformUserScalarWhereInput | PlatformUserScalarWhereInput[]
    OR?: PlatformUserScalarWhereInput[]
    NOT?: PlatformUserScalarWhereInput | PlatformUserScalarWhereInput[]
    id?: StringFilter<"PlatformUser"> | string
    email?: StringFilter<"PlatformUser"> | string
    passwordHash?: StringFilter<"PlatformUser"> | string
    name?: StringFilter<"PlatformUser"> | string
    platformTenantId?: StringNullableFilter<"PlatformUser"> | string | null
    atsUserId?: StringNullableFilter<"PlatformUser"> | string | null
    hrmsAuthUserId?: StringNullableFilter<"PlatformUser"> | string | null
    role?: StringFilter<"PlatformUser"> | string
    isActive?: BoolFilter<"PlatformUser"> | boolean
    mustChangePassword?: BoolFilter<"PlatformUser"> | boolean
    inviteToken?: StringNullableFilter<"PlatformUser"> | string | null
    inviteTokenExpiry?: DateTimeNullableFilter<"PlatformUser"> | Date | string | null
    tokenVersion?: IntFilter<"PlatformUser"> | number
    lastLoginAt?: DateTimeNullableFilter<"PlatformUser"> | Date | string | null
    createdAt?: DateTimeFilter<"PlatformUser"> | Date | string
    updatedAt?: DateTimeFilter<"PlatformUser"> | Date | string
  }

  export type PlatformIntegrationConnectionUpsertWithWhereUniqueWithoutPlatformTenantInput = {
    where: PlatformIntegrationConnectionWhereUniqueInput
    update: XOR<PlatformIntegrationConnectionUpdateWithoutPlatformTenantInput, PlatformIntegrationConnectionUncheckedUpdateWithoutPlatformTenantInput>
    create: XOR<PlatformIntegrationConnectionCreateWithoutPlatformTenantInput, PlatformIntegrationConnectionUncheckedCreateWithoutPlatformTenantInput>
  }

  export type PlatformIntegrationConnectionUpdateWithWhereUniqueWithoutPlatformTenantInput = {
    where: PlatformIntegrationConnectionWhereUniqueInput
    data: XOR<PlatformIntegrationConnectionUpdateWithoutPlatformTenantInput, PlatformIntegrationConnectionUncheckedUpdateWithoutPlatformTenantInput>
  }

  export type PlatformIntegrationConnectionUpdateManyWithWhereWithoutPlatformTenantInput = {
    where: PlatformIntegrationConnectionScalarWhereInput
    data: XOR<PlatformIntegrationConnectionUpdateManyMutationInput, PlatformIntegrationConnectionUncheckedUpdateManyWithoutPlatformTenantInput>
  }

  export type PlatformIntegrationConnectionScalarWhereInput = {
    AND?: PlatformIntegrationConnectionScalarWhereInput | PlatformIntegrationConnectionScalarWhereInput[]
    OR?: PlatformIntegrationConnectionScalarWhereInput[]
    NOT?: PlatformIntegrationConnectionScalarWhereInput | PlatformIntegrationConnectionScalarWhereInput[]
    id?: StringFilter<"PlatformIntegrationConnection"> | string
    platformTenantId?: StringFilter<"PlatformIntegrationConnection"> | string
    provider?: StringFilter<"PlatformIntegrationConnection"> | string
    app?: StringFilter<"PlatformIntegrationConnection"> | string
    status?: StringFilter<"PlatformIntegrationConnection"> | string
    enabled?: BoolFilter<"PlatformIntegrationConnection"> | boolean
    hasToken?: BoolFilter<"PlatformIntegrationConnection"> | boolean
    externalId?: StringNullableFilter<"PlatformIntegrationConnection"> | string | null
    lastSyncedAt?: DateTimeNullableFilter<"PlatformIntegrationConnection"> | Date | string | null
    lastError?: StringNullableFilter<"PlatformIntegrationConnection"> | string | null
    metadataJson?: StringNullableFilter<"PlatformIntegrationConnection"> | string | null
    createdAt?: DateTimeFilter<"PlatformIntegrationConnection"> | Date | string
    updatedAt?: DateTimeFilter<"PlatformIntegrationConnection"> | Date | string
  }

  export type PlatformSsoConfigUpsertWithoutPlatformTenantInput = {
    update: XOR<PlatformSsoConfigUpdateWithoutPlatformTenantInput, PlatformSsoConfigUncheckedUpdateWithoutPlatformTenantInput>
    create: XOR<PlatformSsoConfigCreateWithoutPlatformTenantInput, PlatformSsoConfigUncheckedCreateWithoutPlatformTenantInput>
    where?: PlatformSsoConfigWhereInput
  }

  export type PlatformSsoConfigUpdateToOneWithWhereWithoutPlatformTenantInput = {
    where?: PlatformSsoConfigWhereInput
    data: XOR<PlatformSsoConfigUpdateWithoutPlatformTenantInput, PlatformSsoConfigUncheckedUpdateWithoutPlatformTenantInput>
  }

  export type PlatformSsoConfigUpdateWithoutPlatformTenantInput = {
    id?: StringFieldUpdateOperationsInput | string
    provider?: StringFieldUpdateOperationsInput | string
    enabled?: BoolFieldUpdateOperationsInput | boolean
    autoProvision?: BoolFieldUpdateOperationsInput | boolean
    domain?: NullableStringFieldUpdateOperationsInput | string | null
    enforceSso?: BoolFieldUpdateOperationsInput | boolean
    metadataJson?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PlatformSsoConfigUncheckedUpdateWithoutPlatformTenantInput = {
    id?: StringFieldUpdateOperationsInput | string
    provider?: StringFieldUpdateOperationsInput | string
    enabled?: BoolFieldUpdateOperationsInput | boolean
    autoProvision?: BoolFieldUpdateOperationsInput | boolean
    domain?: NullableStringFieldUpdateOperationsInput | string | null
    enforceSso?: BoolFieldUpdateOperationsInput | boolean
    metadataJson?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PlatformDataResidencyUpsertWithoutPlatformTenantInput = {
    update: XOR<PlatformDataResidencyUpdateWithoutPlatformTenantInput, PlatformDataResidencyUncheckedUpdateWithoutPlatformTenantInput>
    create: XOR<PlatformDataResidencyCreateWithoutPlatformTenantInput, PlatformDataResidencyUncheckedCreateWithoutPlatformTenantInput>
    where?: PlatformDataResidencyWhereInput
  }

  export type PlatformDataResidencyUpdateToOneWithWhereWithoutPlatformTenantInput = {
    where?: PlatformDataResidencyWhereInput
    data: XOR<PlatformDataResidencyUpdateWithoutPlatformTenantInput, PlatformDataResidencyUncheckedUpdateWithoutPlatformTenantInput>
  }

  export type PlatformDataResidencyUpdateWithoutPlatformTenantInput = {
    id?: StringFieldUpdateOperationsInput | string
    primaryRegion?: StringFieldUpdateOperationsInput | string
    backupRegion?: NullableStringFieldUpdateOperationsInput | string | null
    complianceJson?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PlatformDataResidencyUncheckedUpdateWithoutPlatformTenantInput = {
    id?: StringFieldUpdateOperationsInput | string
    primaryRegion?: StringFieldUpdateOperationsInput | string
    backupRegion?: NullableStringFieldUpdateOperationsInput | string | null
    complianceJson?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PlatformIpAllowlistUpsertWithWhereUniqueWithoutPlatformTenantInput = {
    where: PlatformIpAllowlistWhereUniqueInput
    update: XOR<PlatformIpAllowlistUpdateWithoutPlatformTenantInput, PlatformIpAllowlistUncheckedUpdateWithoutPlatformTenantInput>
    create: XOR<PlatformIpAllowlistCreateWithoutPlatformTenantInput, PlatformIpAllowlistUncheckedCreateWithoutPlatformTenantInput>
  }

  export type PlatformIpAllowlistUpdateWithWhereUniqueWithoutPlatformTenantInput = {
    where: PlatformIpAllowlistWhereUniqueInput
    data: XOR<PlatformIpAllowlistUpdateWithoutPlatformTenantInput, PlatformIpAllowlistUncheckedUpdateWithoutPlatformTenantInput>
  }

  export type PlatformIpAllowlistUpdateManyWithWhereWithoutPlatformTenantInput = {
    where: PlatformIpAllowlistScalarWhereInput
    data: XOR<PlatformIpAllowlistUpdateManyMutationInput, PlatformIpAllowlistUncheckedUpdateManyWithoutPlatformTenantInput>
  }

  export type PlatformIpAllowlistScalarWhereInput = {
    AND?: PlatformIpAllowlistScalarWhereInput | PlatformIpAllowlistScalarWhereInput[]
    OR?: PlatformIpAllowlistScalarWhereInput[]
    NOT?: PlatformIpAllowlistScalarWhereInput | PlatformIpAllowlistScalarWhereInput[]
    id?: StringFilter<"PlatformIpAllowlist"> | string
    platformTenantId?: StringFilter<"PlatformIpAllowlist"> | string
    cidr?: StringFilter<"PlatformIpAllowlist"> | string
    label?: StringNullableFilter<"PlatformIpAllowlist"> | string | null
    createdBy?: StringNullableFilter<"PlatformIpAllowlist"> | string | null
    createdAt?: DateTimeFilter<"PlatformIpAllowlist"> | Date | string
  }

  export type PlatformTenantCreateWithoutIntegrationsInput = {
    id?: string
    name: string
    slug: string
    atsOrgId?: string | null
    hrmsCompanyId?: string | null
    ownerUserId?: string | null
    isSuspended?: boolean
    suspendedAt?: Date | string | null
    atsPlan?: string
    hrmsPlan?: string
    createdAt?: Date | string
    updatedAt?: Date | string
    users?: PlatformUserCreateNestedManyWithoutPlatformTenantInput
    ssoConfig?: PlatformSsoConfigCreateNestedOneWithoutPlatformTenantInput
    dataResidency?: PlatformDataResidencyCreateNestedOneWithoutPlatformTenantInput
    ipAllowlist?: PlatformIpAllowlistCreateNestedManyWithoutPlatformTenantInput
  }

  export type PlatformTenantUncheckedCreateWithoutIntegrationsInput = {
    id?: string
    name: string
    slug: string
    atsOrgId?: string | null
    hrmsCompanyId?: string | null
    ownerUserId?: string | null
    isSuspended?: boolean
    suspendedAt?: Date | string | null
    atsPlan?: string
    hrmsPlan?: string
    createdAt?: Date | string
    updatedAt?: Date | string
    users?: PlatformUserUncheckedCreateNestedManyWithoutPlatformTenantInput
    ssoConfig?: PlatformSsoConfigUncheckedCreateNestedOneWithoutPlatformTenantInput
    dataResidency?: PlatformDataResidencyUncheckedCreateNestedOneWithoutPlatformTenantInput
    ipAllowlist?: PlatformIpAllowlistUncheckedCreateNestedManyWithoutPlatformTenantInput
  }

  export type PlatformTenantCreateOrConnectWithoutIntegrationsInput = {
    where: PlatformTenantWhereUniqueInput
    create: XOR<PlatformTenantCreateWithoutIntegrationsInput, PlatformTenantUncheckedCreateWithoutIntegrationsInput>
  }

  export type PlatformTenantUpsertWithoutIntegrationsInput = {
    update: XOR<PlatformTenantUpdateWithoutIntegrationsInput, PlatformTenantUncheckedUpdateWithoutIntegrationsInput>
    create: XOR<PlatformTenantCreateWithoutIntegrationsInput, PlatformTenantUncheckedCreateWithoutIntegrationsInput>
    where?: PlatformTenantWhereInput
  }

  export type PlatformTenantUpdateToOneWithWhereWithoutIntegrationsInput = {
    where?: PlatformTenantWhereInput
    data: XOR<PlatformTenantUpdateWithoutIntegrationsInput, PlatformTenantUncheckedUpdateWithoutIntegrationsInput>
  }

  export type PlatformTenantUpdateWithoutIntegrationsInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    atsOrgId?: NullableStringFieldUpdateOperationsInput | string | null
    hrmsCompanyId?: NullableStringFieldUpdateOperationsInput | string | null
    ownerUserId?: NullableStringFieldUpdateOperationsInput | string | null
    isSuspended?: BoolFieldUpdateOperationsInput | boolean
    suspendedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    atsPlan?: StringFieldUpdateOperationsInput | string
    hrmsPlan?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    users?: PlatformUserUpdateManyWithoutPlatformTenantNestedInput
    ssoConfig?: PlatformSsoConfigUpdateOneWithoutPlatformTenantNestedInput
    dataResidency?: PlatformDataResidencyUpdateOneWithoutPlatformTenantNestedInput
    ipAllowlist?: PlatformIpAllowlistUpdateManyWithoutPlatformTenantNestedInput
  }

  export type PlatformTenantUncheckedUpdateWithoutIntegrationsInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    atsOrgId?: NullableStringFieldUpdateOperationsInput | string | null
    hrmsCompanyId?: NullableStringFieldUpdateOperationsInput | string | null
    ownerUserId?: NullableStringFieldUpdateOperationsInput | string | null
    isSuspended?: BoolFieldUpdateOperationsInput | boolean
    suspendedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    atsPlan?: StringFieldUpdateOperationsInput | string
    hrmsPlan?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    users?: PlatformUserUncheckedUpdateManyWithoutPlatformTenantNestedInput
    ssoConfig?: PlatformSsoConfigUncheckedUpdateOneWithoutPlatformTenantNestedInput
    dataResidency?: PlatformDataResidencyUncheckedUpdateOneWithoutPlatformTenantNestedInput
    ipAllowlist?: PlatformIpAllowlistUncheckedUpdateManyWithoutPlatformTenantNestedInput
  }

  export type PlatformTenantCreateWithoutSsoConfigInput = {
    id?: string
    name: string
    slug: string
    atsOrgId?: string | null
    hrmsCompanyId?: string | null
    ownerUserId?: string | null
    isSuspended?: boolean
    suspendedAt?: Date | string | null
    atsPlan?: string
    hrmsPlan?: string
    createdAt?: Date | string
    updatedAt?: Date | string
    users?: PlatformUserCreateNestedManyWithoutPlatformTenantInput
    integrations?: PlatformIntegrationConnectionCreateNestedManyWithoutPlatformTenantInput
    dataResidency?: PlatformDataResidencyCreateNestedOneWithoutPlatformTenantInput
    ipAllowlist?: PlatformIpAllowlistCreateNestedManyWithoutPlatformTenantInput
  }

  export type PlatformTenantUncheckedCreateWithoutSsoConfigInput = {
    id?: string
    name: string
    slug: string
    atsOrgId?: string | null
    hrmsCompanyId?: string | null
    ownerUserId?: string | null
    isSuspended?: boolean
    suspendedAt?: Date | string | null
    atsPlan?: string
    hrmsPlan?: string
    createdAt?: Date | string
    updatedAt?: Date | string
    users?: PlatformUserUncheckedCreateNestedManyWithoutPlatformTenantInput
    integrations?: PlatformIntegrationConnectionUncheckedCreateNestedManyWithoutPlatformTenantInput
    dataResidency?: PlatformDataResidencyUncheckedCreateNestedOneWithoutPlatformTenantInput
    ipAllowlist?: PlatformIpAllowlistUncheckedCreateNestedManyWithoutPlatformTenantInput
  }

  export type PlatformTenantCreateOrConnectWithoutSsoConfigInput = {
    where: PlatformTenantWhereUniqueInput
    create: XOR<PlatformTenantCreateWithoutSsoConfigInput, PlatformTenantUncheckedCreateWithoutSsoConfigInput>
  }

  export type PlatformTenantUpsertWithoutSsoConfigInput = {
    update: XOR<PlatformTenantUpdateWithoutSsoConfigInput, PlatformTenantUncheckedUpdateWithoutSsoConfigInput>
    create: XOR<PlatformTenantCreateWithoutSsoConfigInput, PlatformTenantUncheckedCreateWithoutSsoConfigInput>
    where?: PlatformTenantWhereInput
  }

  export type PlatformTenantUpdateToOneWithWhereWithoutSsoConfigInput = {
    where?: PlatformTenantWhereInput
    data: XOR<PlatformTenantUpdateWithoutSsoConfigInput, PlatformTenantUncheckedUpdateWithoutSsoConfigInput>
  }

  export type PlatformTenantUpdateWithoutSsoConfigInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    atsOrgId?: NullableStringFieldUpdateOperationsInput | string | null
    hrmsCompanyId?: NullableStringFieldUpdateOperationsInput | string | null
    ownerUserId?: NullableStringFieldUpdateOperationsInput | string | null
    isSuspended?: BoolFieldUpdateOperationsInput | boolean
    suspendedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    atsPlan?: StringFieldUpdateOperationsInput | string
    hrmsPlan?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    users?: PlatformUserUpdateManyWithoutPlatformTenantNestedInput
    integrations?: PlatformIntegrationConnectionUpdateManyWithoutPlatformTenantNestedInput
    dataResidency?: PlatformDataResidencyUpdateOneWithoutPlatformTenantNestedInput
    ipAllowlist?: PlatformIpAllowlistUpdateManyWithoutPlatformTenantNestedInput
  }

  export type PlatformTenantUncheckedUpdateWithoutSsoConfigInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    atsOrgId?: NullableStringFieldUpdateOperationsInput | string | null
    hrmsCompanyId?: NullableStringFieldUpdateOperationsInput | string | null
    ownerUserId?: NullableStringFieldUpdateOperationsInput | string | null
    isSuspended?: BoolFieldUpdateOperationsInput | boolean
    suspendedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    atsPlan?: StringFieldUpdateOperationsInput | string
    hrmsPlan?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    users?: PlatformUserUncheckedUpdateManyWithoutPlatformTenantNestedInput
    integrations?: PlatformIntegrationConnectionUncheckedUpdateManyWithoutPlatformTenantNestedInput
    dataResidency?: PlatformDataResidencyUncheckedUpdateOneWithoutPlatformTenantNestedInput
    ipAllowlist?: PlatformIpAllowlistUncheckedUpdateManyWithoutPlatformTenantNestedInput
  }

  export type PlatformTenantCreateWithoutDataResidencyInput = {
    id?: string
    name: string
    slug: string
    atsOrgId?: string | null
    hrmsCompanyId?: string | null
    ownerUserId?: string | null
    isSuspended?: boolean
    suspendedAt?: Date | string | null
    atsPlan?: string
    hrmsPlan?: string
    createdAt?: Date | string
    updatedAt?: Date | string
    users?: PlatformUserCreateNestedManyWithoutPlatformTenantInput
    integrations?: PlatformIntegrationConnectionCreateNestedManyWithoutPlatformTenantInput
    ssoConfig?: PlatformSsoConfigCreateNestedOneWithoutPlatformTenantInput
    ipAllowlist?: PlatformIpAllowlistCreateNestedManyWithoutPlatformTenantInput
  }

  export type PlatformTenantUncheckedCreateWithoutDataResidencyInput = {
    id?: string
    name: string
    slug: string
    atsOrgId?: string | null
    hrmsCompanyId?: string | null
    ownerUserId?: string | null
    isSuspended?: boolean
    suspendedAt?: Date | string | null
    atsPlan?: string
    hrmsPlan?: string
    createdAt?: Date | string
    updatedAt?: Date | string
    users?: PlatformUserUncheckedCreateNestedManyWithoutPlatformTenantInput
    integrations?: PlatformIntegrationConnectionUncheckedCreateNestedManyWithoutPlatformTenantInput
    ssoConfig?: PlatformSsoConfigUncheckedCreateNestedOneWithoutPlatformTenantInput
    ipAllowlist?: PlatformIpAllowlistUncheckedCreateNestedManyWithoutPlatformTenantInput
  }

  export type PlatformTenantCreateOrConnectWithoutDataResidencyInput = {
    where: PlatformTenantWhereUniqueInput
    create: XOR<PlatformTenantCreateWithoutDataResidencyInput, PlatformTenantUncheckedCreateWithoutDataResidencyInput>
  }

  export type PlatformTenantUpsertWithoutDataResidencyInput = {
    update: XOR<PlatformTenantUpdateWithoutDataResidencyInput, PlatformTenantUncheckedUpdateWithoutDataResidencyInput>
    create: XOR<PlatformTenantCreateWithoutDataResidencyInput, PlatformTenantUncheckedCreateWithoutDataResidencyInput>
    where?: PlatformTenantWhereInput
  }

  export type PlatformTenantUpdateToOneWithWhereWithoutDataResidencyInput = {
    where?: PlatformTenantWhereInput
    data: XOR<PlatformTenantUpdateWithoutDataResidencyInput, PlatformTenantUncheckedUpdateWithoutDataResidencyInput>
  }

  export type PlatformTenantUpdateWithoutDataResidencyInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    atsOrgId?: NullableStringFieldUpdateOperationsInput | string | null
    hrmsCompanyId?: NullableStringFieldUpdateOperationsInput | string | null
    ownerUserId?: NullableStringFieldUpdateOperationsInput | string | null
    isSuspended?: BoolFieldUpdateOperationsInput | boolean
    suspendedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    atsPlan?: StringFieldUpdateOperationsInput | string
    hrmsPlan?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    users?: PlatformUserUpdateManyWithoutPlatformTenantNestedInput
    integrations?: PlatformIntegrationConnectionUpdateManyWithoutPlatformTenantNestedInput
    ssoConfig?: PlatformSsoConfigUpdateOneWithoutPlatformTenantNestedInput
    ipAllowlist?: PlatformIpAllowlistUpdateManyWithoutPlatformTenantNestedInput
  }

  export type PlatformTenantUncheckedUpdateWithoutDataResidencyInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    atsOrgId?: NullableStringFieldUpdateOperationsInput | string | null
    hrmsCompanyId?: NullableStringFieldUpdateOperationsInput | string | null
    ownerUserId?: NullableStringFieldUpdateOperationsInput | string | null
    isSuspended?: BoolFieldUpdateOperationsInput | boolean
    suspendedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    atsPlan?: StringFieldUpdateOperationsInput | string
    hrmsPlan?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    users?: PlatformUserUncheckedUpdateManyWithoutPlatformTenantNestedInput
    integrations?: PlatformIntegrationConnectionUncheckedUpdateManyWithoutPlatformTenantNestedInput
    ssoConfig?: PlatformSsoConfigUncheckedUpdateOneWithoutPlatformTenantNestedInput
    ipAllowlist?: PlatformIpAllowlistUncheckedUpdateManyWithoutPlatformTenantNestedInput
  }

  export type PlatformTenantCreateWithoutUsersInput = {
    id?: string
    name: string
    slug: string
    atsOrgId?: string | null
    hrmsCompanyId?: string | null
    ownerUserId?: string | null
    isSuspended?: boolean
    suspendedAt?: Date | string | null
    atsPlan?: string
    hrmsPlan?: string
    createdAt?: Date | string
    updatedAt?: Date | string
    integrations?: PlatformIntegrationConnectionCreateNestedManyWithoutPlatformTenantInput
    ssoConfig?: PlatformSsoConfigCreateNestedOneWithoutPlatformTenantInput
    dataResidency?: PlatformDataResidencyCreateNestedOneWithoutPlatformTenantInput
    ipAllowlist?: PlatformIpAllowlistCreateNestedManyWithoutPlatformTenantInput
  }

  export type PlatformTenantUncheckedCreateWithoutUsersInput = {
    id?: string
    name: string
    slug: string
    atsOrgId?: string | null
    hrmsCompanyId?: string | null
    ownerUserId?: string | null
    isSuspended?: boolean
    suspendedAt?: Date | string | null
    atsPlan?: string
    hrmsPlan?: string
    createdAt?: Date | string
    updatedAt?: Date | string
    integrations?: PlatformIntegrationConnectionUncheckedCreateNestedManyWithoutPlatformTenantInput
    ssoConfig?: PlatformSsoConfigUncheckedCreateNestedOneWithoutPlatformTenantInput
    dataResidency?: PlatformDataResidencyUncheckedCreateNestedOneWithoutPlatformTenantInput
    ipAllowlist?: PlatformIpAllowlistUncheckedCreateNestedManyWithoutPlatformTenantInput
  }

  export type PlatformTenantCreateOrConnectWithoutUsersInput = {
    where: PlatformTenantWhereUniqueInput
    create: XOR<PlatformTenantCreateWithoutUsersInput, PlatformTenantUncheckedCreateWithoutUsersInput>
  }

  export type PlatformUserSessionCreateWithoutUserInput = {
    id?: string
    ipAddress?: string | null
    userAgent?: string | null
    createdAt?: Date | string
    lastSeenAt?: Date | string
    expiresAt: Date | string
    revokedAt?: Date | string | null
  }

  export type PlatformUserSessionUncheckedCreateWithoutUserInput = {
    id?: string
    ipAddress?: string | null
    userAgent?: string | null
    createdAt?: Date | string
    lastSeenAt?: Date | string
    expiresAt: Date | string
    revokedAt?: Date | string | null
  }

  export type PlatformUserSessionCreateOrConnectWithoutUserInput = {
    where: PlatformUserSessionWhereUniqueInput
    create: XOR<PlatformUserSessionCreateWithoutUserInput, PlatformUserSessionUncheckedCreateWithoutUserInput>
  }

  export type PlatformUserSessionCreateManyUserInputEnvelope = {
    data: PlatformUserSessionCreateManyUserInput | PlatformUserSessionCreateManyUserInput[]
  }

  export type PlatformTenantUpsertWithoutUsersInput = {
    update: XOR<PlatformTenantUpdateWithoutUsersInput, PlatformTenantUncheckedUpdateWithoutUsersInput>
    create: XOR<PlatformTenantCreateWithoutUsersInput, PlatformTenantUncheckedCreateWithoutUsersInput>
    where?: PlatformTenantWhereInput
  }

  export type PlatformTenantUpdateToOneWithWhereWithoutUsersInput = {
    where?: PlatformTenantWhereInput
    data: XOR<PlatformTenantUpdateWithoutUsersInput, PlatformTenantUncheckedUpdateWithoutUsersInput>
  }

  export type PlatformTenantUpdateWithoutUsersInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    atsOrgId?: NullableStringFieldUpdateOperationsInput | string | null
    hrmsCompanyId?: NullableStringFieldUpdateOperationsInput | string | null
    ownerUserId?: NullableStringFieldUpdateOperationsInput | string | null
    isSuspended?: BoolFieldUpdateOperationsInput | boolean
    suspendedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    atsPlan?: StringFieldUpdateOperationsInput | string
    hrmsPlan?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    integrations?: PlatformIntegrationConnectionUpdateManyWithoutPlatformTenantNestedInput
    ssoConfig?: PlatformSsoConfigUpdateOneWithoutPlatformTenantNestedInput
    dataResidency?: PlatformDataResidencyUpdateOneWithoutPlatformTenantNestedInput
    ipAllowlist?: PlatformIpAllowlistUpdateManyWithoutPlatformTenantNestedInput
  }

  export type PlatformTenantUncheckedUpdateWithoutUsersInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    atsOrgId?: NullableStringFieldUpdateOperationsInput | string | null
    hrmsCompanyId?: NullableStringFieldUpdateOperationsInput | string | null
    ownerUserId?: NullableStringFieldUpdateOperationsInput | string | null
    isSuspended?: BoolFieldUpdateOperationsInput | boolean
    suspendedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    atsPlan?: StringFieldUpdateOperationsInput | string
    hrmsPlan?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    integrations?: PlatformIntegrationConnectionUncheckedUpdateManyWithoutPlatformTenantNestedInput
    ssoConfig?: PlatformSsoConfigUncheckedUpdateOneWithoutPlatformTenantNestedInput
    dataResidency?: PlatformDataResidencyUncheckedUpdateOneWithoutPlatformTenantNestedInput
    ipAllowlist?: PlatformIpAllowlistUncheckedUpdateManyWithoutPlatformTenantNestedInput
  }

  export type PlatformUserSessionUpsertWithWhereUniqueWithoutUserInput = {
    where: PlatformUserSessionWhereUniqueInput
    update: XOR<PlatformUserSessionUpdateWithoutUserInput, PlatformUserSessionUncheckedUpdateWithoutUserInput>
    create: XOR<PlatformUserSessionCreateWithoutUserInput, PlatformUserSessionUncheckedCreateWithoutUserInput>
  }

  export type PlatformUserSessionUpdateWithWhereUniqueWithoutUserInput = {
    where: PlatformUserSessionWhereUniqueInput
    data: XOR<PlatformUserSessionUpdateWithoutUserInput, PlatformUserSessionUncheckedUpdateWithoutUserInput>
  }

  export type PlatformUserSessionUpdateManyWithWhereWithoutUserInput = {
    where: PlatformUserSessionScalarWhereInput
    data: XOR<PlatformUserSessionUpdateManyMutationInput, PlatformUserSessionUncheckedUpdateManyWithoutUserInput>
  }

  export type PlatformUserSessionScalarWhereInput = {
    AND?: PlatformUserSessionScalarWhereInput | PlatformUserSessionScalarWhereInput[]
    OR?: PlatformUserSessionScalarWhereInput[]
    NOT?: PlatformUserSessionScalarWhereInput | PlatformUserSessionScalarWhereInput[]
    id?: StringFilter<"PlatformUserSession"> | string
    userId?: StringFilter<"PlatformUserSession"> | string
    ipAddress?: StringNullableFilter<"PlatformUserSession"> | string | null
    userAgent?: StringNullableFilter<"PlatformUserSession"> | string | null
    createdAt?: DateTimeFilter<"PlatformUserSession"> | Date | string
    lastSeenAt?: DateTimeFilter<"PlatformUserSession"> | Date | string
    expiresAt?: DateTimeFilter<"PlatformUserSession"> | Date | string
    revokedAt?: DateTimeNullableFilter<"PlatformUserSession"> | Date | string | null
  }

  export type PlatformUserCreateWithoutSessionsInput = {
    id?: string
    email: string
    passwordHash: string
    name: string
    atsUserId?: string | null
    hrmsAuthUserId?: string | null
    role?: string
    isActive?: boolean
    mustChangePassword?: boolean
    inviteToken?: string | null
    inviteTokenExpiry?: Date | string | null
    tokenVersion?: number
    lastLoginAt?: Date | string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    platformTenant?: PlatformTenantCreateNestedOneWithoutUsersInput
  }

  export type PlatformUserUncheckedCreateWithoutSessionsInput = {
    id?: string
    email: string
    passwordHash: string
    name: string
    platformTenantId?: string | null
    atsUserId?: string | null
    hrmsAuthUserId?: string | null
    role?: string
    isActive?: boolean
    mustChangePassword?: boolean
    inviteToken?: string | null
    inviteTokenExpiry?: Date | string | null
    tokenVersion?: number
    lastLoginAt?: Date | string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type PlatformUserCreateOrConnectWithoutSessionsInput = {
    where: PlatformUserWhereUniqueInput
    create: XOR<PlatformUserCreateWithoutSessionsInput, PlatformUserUncheckedCreateWithoutSessionsInput>
  }

  export type PlatformUserUpsertWithoutSessionsInput = {
    update: XOR<PlatformUserUpdateWithoutSessionsInput, PlatformUserUncheckedUpdateWithoutSessionsInput>
    create: XOR<PlatformUserCreateWithoutSessionsInput, PlatformUserUncheckedCreateWithoutSessionsInput>
    where?: PlatformUserWhereInput
  }

  export type PlatformUserUpdateToOneWithWhereWithoutSessionsInput = {
    where?: PlatformUserWhereInput
    data: XOR<PlatformUserUpdateWithoutSessionsInput, PlatformUserUncheckedUpdateWithoutSessionsInput>
  }

  export type PlatformUserUpdateWithoutSessionsInput = {
    id?: StringFieldUpdateOperationsInput | string
    email?: StringFieldUpdateOperationsInput | string
    passwordHash?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    atsUserId?: NullableStringFieldUpdateOperationsInput | string | null
    hrmsAuthUserId?: NullableStringFieldUpdateOperationsInput | string | null
    role?: StringFieldUpdateOperationsInput | string
    isActive?: BoolFieldUpdateOperationsInput | boolean
    mustChangePassword?: BoolFieldUpdateOperationsInput | boolean
    inviteToken?: NullableStringFieldUpdateOperationsInput | string | null
    inviteTokenExpiry?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    tokenVersion?: IntFieldUpdateOperationsInput | number
    lastLoginAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    platformTenant?: PlatformTenantUpdateOneWithoutUsersNestedInput
  }

  export type PlatformUserUncheckedUpdateWithoutSessionsInput = {
    id?: StringFieldUpdateOperationsInput | string
    email?: StringFieldUpdateOperationsInput | string
    passwordHash?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    platformTenantId?: NullableStringFieldUpdateOperationsInput | string | null
    atsUserId?: NullableStringFieldUpdateOperationsInput | string | null
    hrmsAuthUserId?: NullableStringFieldUpdateOperationsInput | string | null
    role?: StringFieldUpdateOperationsInput | string
    isActive?: BoolFieldUpdateOperationsInput | boolean
    mustChangePassword?: BoolFieldUpdateOperationsInput | boolean
    inviteToken?: NullableStringFieldUpdateOperationsInput | string | null
    inviteTokenExpiry?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    tokenVersion?: IntFieldUpdateOperationsInput | number
    lastLoginAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PlatformTenantCreateWithoutIpAllowlistInput = {
    id?: string
    name: string
    slug: string
    atsOrgId?: string | null
    hrmsCompanyId?: string | null
    ownerUserId?: string | null
    isSuspended?: boolean
    suspendedAt?: Date | string | null
    atsPlan?: string
    hrmsPlan?: string
    createdAt?: Date | string
    updatedAt?: Date | string
    users?: PlatformUserCreateNestedManyWithoutPlatformTenantInput
    integrations?: PlatformIntegrationConnectionCreateNestedManyWithoutPlatformTenantInput
    ssoConfig?: PlatformSsoConfigCreateNestedOneWithoutPlatformTenantInput
    dataResidency?: PlatformDataResidencyCreateNestedOneWithoutPlatformTenantInput
  }

  export type PlatformTenantUncheckedCreateWithoutIpAllowlistInput = {
    id?: string
    name: string
    slug: string
    atsOrgId?: string | null
    hrmsCompanyId?: string | null
    ownerUserId?: string | null
    isSuspended?: boolean
    suspendedAt?: Date | string | null
    atsPlan?: string
    hrmsPlan?: string
    createdAt?: Date | string
    updatedAt?: Date | string
    users?: PlatformUserUncheckedCreateNestedManyWithoutPlatformTenantInput
    integrations?: PlatformIntegrationConnectionUncheckedCreateNestedManyWithoutPlatformTenantInput
    ssoConfig?: PlatformSsoConfigUncheckedCreateNestedOneWithoutPlatformTenantInput
    dataResidency?: PlatformDataResidencyUncheckedCreateNestedOneWithoutPlatformTenantInput
  }

  export type PlatformTenantCreateOrConnectWithoutIpAllowlistInput = {
    where: PlatformTenantWhereUniqueInput
    create: XOR<PlatformTenantCreateWithoutIpAllowlistInput, PlatformTenantUncheckedCreateWithoutIpAllowlistInput>
  }

  export type PlatformTenantUpsertWithoutIpAllowlistInput = {
    update: XOR<PlatformTenantUpdateWithoutIpAllowlistInput, PlatformTenantUncheckedUpdateWithoutIpAllowlistInput>
    create: XOR<PlatformTenantCreateWithoutIpAllowlistInput, PlatformTenantUncheckedCreateWithoutIpAllowlistInput>
    where?: PlatformTenantWhereInput
  }

  export type PlatformTenantUpdateToOneWithWhereWithoutIpAllowlistInput = {
    where?: PlatformTenantWhereInput
    data: XOR<PlatformTenantUpdateWithoutIpAllowlistInput, PlatformTenantUncheckedUpdateWithoutIpAllowlistInput>
  }

  export type PlatformTenantUpdateWithoutIpAllowlistInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    atsOrgId?: NullableStringFieldUpdateOperationsInput | string | null
    hrmsCompanyId?: NullableStringFieldUpdateOperationsInput | string | null
    ownerUserId?: NullableStringFieldUpdateOperationsInput | string | null
    isSuspended?: BoolFieldUpdateOperationsInput | boolean
    suspendedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    atsPlan?: StringFieldUpdateOperationsInput | string
    hrmsPlan?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    users?: PlatformUserUpdateManyWithoutPlatformTenantNestedInput
    integrations?: PlatformIntegrationConnectionUpdateManyWithoutPlatformTenantNestedInput
    ssoConfig?: PlatformSsoConfigUpdateOneWithoutPlatformTenantNestedInput
    dataResidency?: PlatformDataResidencyUpdateOneWithoutPlatformTenantNestedInput
  }

  export type PlatformTenantUncheckedUpdateWithoutIpAllowlistInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    atsOrgId?: NullableStringFieldUpdateOperationsInput | string | null
    hrmsCompanyId?: NullableStringFieldUpdateOperationsInput | string | null
    ownerUserId?: NullableStringFieldUpdateOperationsInput | string | null
    isSuspended?: BoolFieldUpdateOperationsInput | boolean
    suspendedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    atsPlan?: StringFieldUpdateOperationsInput | string
    hrmsPlan?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    users?: PlatformUserUncheckedUpdateManyWithoutPlatformTenantNestedInput
    integrations?: PlatformIntegrationConnectionUncheckedUpdateManyWithoutPlatformTenantNestedInput
    ssoConfig?: PlatformSsoConfigUncheckedUpdateOneWithoutPlatformTenantNestedInput
    dataResidency?: PlatformDataResidencyUncheckedUpdateOneWithoutPlatformTenantNestedInput
  }

  export type VendorInstallCreateWithoutLicenseInput = {
    id?: string
    installId: string
    domain: string
    operatorEmail?: string | null
    appVersion?: string | null
    tenantCount?: number
    lastSeenAt: Date | string
    createdAt?: Date | string
  }

  export type VendorInstallUncheckedCreateWithoutLicenseInput = {
    id?: string
    installId: string
    domain: string
    operatorEmail?: string | null
    appVersion?: string | null
    tenantCount?: number
    lastSeenAt: Date | string
    createdAt?: Date | string
  }

  export type VendorInstallCreateOrConnectWithoutLicenseInput = {
    where: VendorInstallWhereUniqueInput
    create: XOR<VendorInstallCreateWithoutLicenseInput, VendorInstallUncheckedCreateWithoutLicenseInput>
  }

  export type VendorInstallCreateManyLicenseInputEnvelope = {
    data: VendorInstallCreateManyLicenseInput | VendorInstallCreateManyLicenseInput[]
  }

  export type VendorInstallUpsertWithWhereUniqueWithoutLicenseInput = {
    where: VendorInstallWhereUniqueInput
    update: XOR<VendorInstallUpdateWithoutLicenseInput, VendorInstallUncheckedUpdateWithoutLicenseInput>
    create: XOR<VendorInstallCreateWithoutLicenseInput, VendorInstallUncheckedCreateWithoutLicenseInput>
  }

  export type VendorInstallUpdateWithWhereUniqueWithoutLicenseInput = {
    where: VendorInstallWhereUniqueInput
    data: XOR<VendorInstallUpdateWithoutLicenseInput, VendorInstallUncheckedUpdateWithoutLicenseInput>
  }

  export type VendorInstallUpdateManyWithWhereWithoutLicenseInput = {
    where: VendorInstallScalarWhereInput
    data: XOR<VendorInstallUpdateManyMutationInput, VendorInstallUncheckedUpdateManyWithoutLicenseInput>
  }

  export type VendorInstallScalarWhereInput = {
    AND?: VendorInstallScalarWhereInput | VendorInstallScalarWhereInput[]
    OR?: VendorInstallScalarWhereInput[]
    NOT?: VendorInstallScalarWhereInput | VendorInstallScalarWhereInput[]
    id?: StringFilter<"VendorInstall"> | string
    licenseId?: StringFilter<"VendorInstall"> | string
    installId?: StringFilter<"VendorInstall"> | string
    domain?: StringFilter<"VendorInstall"> | string
    operatorEmail?: StringNullableFilter<"VendorInstall"> | string | null
    appVersion?: StringNullableFilter<"VendorInstall"> | string | null
    tenantCount?: IntFilter<"VendorInstall"> | number
    lastSeenAt?: DateTimeFilter<"VendorInstall"> | Date | string
    createdAt?: DateTimeFilter<"VendorInstall"> | Date | string
  }

  export type VendorLicenseCreateWithoutInstallsInput = {
    id?: string
    keyHash: string
    keyPrefix: string
    label: string
    clientName?: string | null
    clientEmail?: string | null
    status?: string
    maxInstalls?: number
    notes?: string | null
    createdAt?: Date | string
    revokedAt?: Date | string | null
  }

  export type VendorLicenseUncheckedCreateWithoutInstallsInput = {
    id?: string
    keyHash: string
    keyPrefix: string
    label: string
    clientName?: string | null
    clientEmail?: string | null
    status?: string
    maxInstalls?: number
    notes?: string | null
    createdAt?: Date | string
    revokedAt?: Date | string | null
  }

  export type VendorLicenseCreateOrConnectWithoutInstallsInput = {
    where: VendorLicenseWhereUniqueInput
    create: XOR<VendorLicenseCreateWithoutInstallsInput, VendorLicenseUncheckedCreateWithoutInstallsInput>
  }

  export type VendorLicenseUpsertWithoutInstallsInput = {
    update: XOR<VendorLicenseUpdateWithoutInstallsInput, VendorLicenseUncheckedUpdateWithoutInstallsInput>
    create: XOR<VendorLicenseCreateWithoutInstallsInput, VendorLicenseUncheckedCreateWithoutInstallsInput>
    where?: VendorLicenseWhereInput
  }

  export type VendorLicenseUpdateToOneWithWhereWithoutInstallsInput = {
    where?: VendorLicenseWhereInput
    data: XOR<VendorLicenseUpdateWithoutInstallsInput, VendorLicenseUncheckedUpdateWithoutInstallsInput>
  }

  export type VendorLicenseUpdateWithoutInstallsInput = {
    id?: StringFieldUpdateOperationsInput | string
    keyHash?: StringFieldUpdateOperationsInput | string
    keyPrefix?: StringFieldUpdateOperationsInput | string
    label?: StringFieldUpdateOperationsInput | string
    clientName?: NullableStringFieldUpdateOperationsInput | string | null
    clientEmail?: NullableStringFieldUpdateOperationsInput | string | null
    status?: StringFieldUpdateOperationsInput | string
    maxInstalls?: IntFieldUpdateOperationsInput | number
    notes?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    revokedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
  }

  export type VendorLicenseUncheckedUpdateWithoutInstallsInput = {
    id?: StringFieldUpdateOperationsInput | string
    keyHash?: StringFieldUpdateOperationsInput | string
    keyPrefix?: StringFieldUpdateOperationsInput | string
    label?: StringFieldUpdateOperationsInput | string
    clientName?: NullableStringFieldUpdateOperationsInput | string | null
    clientEmail?: NullableStringFieldUpdateOperationsInput | string | null
    status?: StringFieldUpdateOperationsInput | string
    maxInstalls?: IntFieldUpdateOperationsInput | number
    notes?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    revokedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
  }

  export type PlatformUserCreateManyPlatformTenantInput = {
    id?: string
    email: string
    passwordHash: string
    name: string
    atsUserId?: string | null
    hrmsAuthUserId?: string | null
    role?: string
    isActive?: boolean
    mustChangePassword?: boolean
    inviteToken?: string | null
    inviteTokenExpiry?: Date | string | null
    tokenVersion?: number
    lastLoginAt?: Date | string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type PlatformIntegrationConnectionCreateManyPlatformTenantInput = {
    id?: string
    provider: string
    app: string
    status?: string
    enabled?: boolean
    hasToken?: boolean
    externalId?: string | null
    lastSyncedAt?: Date | string | null
    lastError?: string | null
    metadataJson?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type PlatformIpAllowlistCreateManyPlatformTenantInput = {
    id?: string
    cidr: string
    label?: string | null
    createdBy?: string | null
    createdAt?: Date | string
  }

  export type PlatformUserUpdateWithoutPlatformTenantInput = {
    id?: StringFieldUpdateOperationsInput | string
    email?: StringFieldUpdateOperationsInput | string
    passwordHash?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    atsUserId?: NullableStringFieldUpdateOperationsInput | string | null
    hrmsAuthUserId?: NullableStringFieldUpdateOperationsInput | string | null
    role?: StringFieldUpdateOperationsInput | string
    isActive?: BoolFieldUpdateOperationsInput | boolean
    mustChangePassword?: BoolFieldUpdateOperationsInput | boolean
    inviteToken?: NullableStringFieldUpdateOperationsInput | string | null
    inviteTokenExpiry?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    tokenVersion?: IntFieldUpdateOperationsInput | number
    lastLoginAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    sessions?: PlatformUserSessionUpdateManyWithoutUserNestedInput
  }

  export type PlatformUserUncheckedUpdateWithoutPlatformTenantInput = {
    id?: StringFieldUpdateOperationsInput | string
    email?: StringFieldUpdateOperationsInput | string
    passwordHash?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    atsUserId?: NullableStringFieldUpdateOperationsInput | string | null
    hrmsAuthUserId?: NullableStringFieldUpdateOperationsInput | string | null
    role?: StringFieldUpdateOperationsInput | string
    isActive?: BoolFieldUpdateOperationsInput | boolean
    mustChangePassword?: BoolFieldUpdateOperationsInput | boolean
    inviteToken?: NullableStringFieldUpdateOperationsInput | string | null
    inviteTokenExpiry?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    tokenVersion?: IntFieldUpdateOperationsInput | number
    lastLoginAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    sessions?: PlatformUserSessionUncheckedUpdateManyWithoutUserNestedInput
  }

  export type PlatformUserUncheckedUpdateManyWithoutPlatformTenantInput = {
    id?: StringFieldUpdateOperationsInput | string
    email?: StringFieldUpdateOperationsInput | string
    passwordHash?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    atsUserId?: NullableStringFieldUpdateOperationsInput | string | null
    hrmsAuthUserId?: NullableStringFieldUpdateOperationsInput | string | null
    role?: StringFieldUpdateOperationsInput | string
    isActive?: BoolFieldUpdateOperationsInput | boolean
    mustChangePassword?: BoolFieldUpdateOperationsInput | boolean
    inviteToken?: NullableStringFieldUpdateOperationsInput | string | null
    inviteTokenExpiry?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    tokenVersion?: IntFieldUpdateOperationsInput | number
    lastLoginAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PlatformIntegrationConnectionUpdateWithoutPlatformTenantInput = {
    id?: StringFieldUpdateOperationsInput | string
    provider?: StringFieldUpdateOperationsInput | string
    app?: StringFieldUpdateOperationsInput | string
    status?: StringFieldUpdateOperationsInput | string
    enabled?: BoolFieldUpdateOperationsInput | boolean
    hasToken?: BoolFieldUpdateOperationsInput | boolean
    externalId?: NullableStringFieldUpdateOperationsInput | string | null
    lastSyncedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    lastError?: NullableStringFieldUpdateOperationsInput | string | null
    metadataJson?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PlatformIntegrationConnectionUncheckedUpdateWithoutPlatformTenantInput = {
    id?: StringFieldUpdateOperationsInput | string
    provider?: StringFieldUpdateOperationsInput | string
    app?: StringFieldUpdateOperationsInput | string
    status?: StringFieldUpdateOperationsInput | string
    enabled?: BoolFieldUpdateOperationsInput | boolean
    hasToken?: BoolFieldUpdateOperationsInput | boolean
    externalId?: NullableStringFieldUpdateOperationsInput | string | null
    lastSyncedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    lastError?: NullableStringFieldUpdateOperationsInput | string | null
    metadataJson?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PlatformIntegrationConnectionUncheckedUpdateManyWithoutPlatformTenantInput = {
    id?: StringFieldUpdateOperationsInput | string
    provider?: StringFieldUpdateOperationsInput | string
    app?: StringFieldUpdateOperationsInput | string
    status?: StringFieldUpdateOperationsInput | string
    enabled?: BoolFieldUpdateOperationsInput | boolean
    hasToken?: BoolFieldUpdateOperationsInput | boolean
    externalId?: NullableStringFieldUpdateOperationsInput | string | null
    lastSyncedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    lastError?: NullableStringFieldUpdateOperationsInput | string | null
    metadataJson?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PlatformIpAllowlistUpdateWithoutPlatformTenantInput = {
    id?: StringFieldUpdateOperationsInput | string
    cidr?: StringFieldUpdateOperationsInput | string
    label?: NullableStringFieldUpdateOperationsInput | string | null
    createdBy?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PlatformIpAllowlistUncheckedUpdateWithoutPlatformTenantInput = {
    id?: StringFieldUpdateOperationsInput | string
    cidr?: StringFieldUpdateOperationsInput | string
    label?: NullableStringFieldUpdateOperationsInput | string | null
    createdBy?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PlatformIpAllowlistUncheckedUpdateManyWithoutPlatformTenantInput = {
    id?: StringFieldUpdateOperationsInput | string
    cidr?: StringFieldUpdateOperationsInput | string
    label?: NullableStringFieldUpdateOperationsInput | string | null
    createdBy?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PlatformUserSessionCreateManyUserInput = {
    id?: string
    ipAddress?: string | null
    userAgent?: string | null
    createdAt?: Date | string
    lastSeenAt?: Date | string
    expiresAt: Date | string
    revokedAt?: Date | string | null
  }

  export type PlatformUserSessionUpdateWithoutUserInput = {
    id?: StringFieldUpdateOperationsInput | string
    ipAddress?: NullableStringFieldUpdateOperationsInput | string | null
    userAgent?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    lastSeenAt?: DateTimeFieldUpdateOperationsInput | Date | string
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    revokedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
  }

  export type PlatformUserSessionUncheckedUpdateWithoutUserInput = {
    id?: StringFieldUpdateOperationsInput | string
    ipAddress?: NullableStringFieldUpdateOperationsInput | string | null
    userAgent?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    lastSeenAt?: DateTimeFieldUpdateOperationsInput | Date | string
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    revokedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
  }

  export type PlatformUserSessionUncheckedUpdateManyWithoutUserInput = {
    id?: StringFieldUpdateOperationsInput | string
    ipAddress?: NullableStringFieldUpdateOperationsInput | string | null
    userAgent?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    lastSeenAt?: DateTimeFieldUpdateOperationsInput | Date | string
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    revokedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
  }

  export type VendorInstallCreateManyLicenseInput = {
    id?: string
    installId: string
    domain: string
    operatorEmail?: string | null
    appVersion?: string | null
    tenantCount?: number
    lastSeenAt: Date | string
    createdAt?: Date | string
  }

  export type VendorInstallUpdateWithoutLicenseInput = {
    id?: StringFieldUpdateOperationsInput | string
    installId?: StringFieldUpdateOperationsInput | string
    domain?: StringFieldUpdateOperationsInput | string
    operatorEmail?: NullableStringFieldUpdateOperationsInput | string | null
    appVersion?: NullableStringFieldUpdateOperationsInput | string | null
    tenantCount?: IntFieldUpdateOperationsInput | number
    lastSeenAt?: DateTimeFieldUpdateOperationsInput | Date | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type VendorInstallUncheckedUpdateWithoutLicenseInput = {
    id?: StringFieldUpdateOperationsInput | string
    installId?: StringFieldUpdateOperationsInput | string
    domain?: StringFieldUpdateOperationsInput | string
    operatorEmail?: NullableStringFieldUpdateOperationsInput | string | null
    appVersion?: NullableStringFieldUpdateOperationsInput | string | null
    tenantCount?: IntFieldUpdateOperationsInput | number
    lastSeenAt?: DateTimeFieldUpdateOperationsInput | Date | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type VendorInstallUncheckedUpdateManyWithoutLicenseInput = {
    id?: StringFieldUpdateOperationsInput | string
    installId?: StringFieldUpdateOperationsInput | string
    domain?: StringFieldUpdateOperationsInput | string
    operatorEmail?: NullableStringFieldUpdateOperationsInput | string | null
    appVersion?: NullableStringFieldUpdateOperationsInput | string | null
    tenantCount?: IntFieldUpdateOperationsInput | number
    lastSeenAt?: DateTimeFieldUpdateOperationsInput | Date | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }



  /**
   * Batch Payload for updateMany & deleteMany & createMany
   */

  export type BatchPayload = {
    count: number
  }

  /**
   * DMMF
   */
  export const dmmf: runtime.BaseDMMF
}