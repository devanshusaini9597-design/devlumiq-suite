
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
 * Model PlatformUser
 * 
 */
export type PlatformUser = $Result.DefaultSelection<Prisma.$PlatformUserPayload>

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
   * `prisma.platformUser`: Exposes CRUD operations for the **PlatformUser** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more PlatformUsers
    * const platformUsers = await prisma.platformUser.findMany()
    * ```
    */
  get platformUser(): Prisma.PlatformUserDelegate<ExtArgs, ClientOptions>;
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
    PlatformUser: 'PlatformUser'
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
      modelProps: "blogPost" | "adminSession" | "platformTenant" | "platformUser"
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
    platformUser?: PlatformUserOmit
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
  }

  export type PlatformTenantCountOutputTypeSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    users?: boolean | PlatformTenantCountOutputTypeCountUsersArgs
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
    isSuspended?: boolean
    suspendedAt?: boolean
    atsPlan?: boolean
    hrmsPlan?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    users?: boolean | PlatformTenant$usersArgs<ExtArgs>
    _count?: boolean | PlatformTenantCountOutputTypeDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["platformTenant"]>

  export type PlatformTenantSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    name?: boolean
    slug?: boolean
    atsOrgId?: boolean
    hrmsCompanyId?: boolean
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
    isSuspended?: boolean
    suspendedAt?: boolean
    atsPlan?: boolean
    hrmsPlan?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }

  export type PlatformTenantOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "name" | "slug" | "atsOrgId" | "hrmsCompanyId" | "isSuspended" | "suspendedAt" | "atsPlan" | "hrmsPlan" | "createdAt" | "updatedAt", ExtArgs["result"]["platformTenant"]>
  export type PlatformTenantInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    users?: boolean | PlatformTenant$usersArgs<ExtArgs>
    _count?: boolean | PlatformTenantCountOutputTypeDefaultArgs<ExtArgs>
  }
  export type PlatformTenantIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {}
  export type PlatformTenantIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {}

  export type $PlatformTenantPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "PlatformTenant"
    objects: {
      users: Prisma.$PlatformUserPayload<ExtArgs>[]
    }
    scalars: $Extensions.GetPayloadResult<{
      id: string
      name: string
      slug: string
      atsOrgId: string | null
      hrmsCompanyId: string | null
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
    tokenVersion?: boolean
    lastLoginAt?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    platformTenant?: boolean | PlatformUser$platformTenantArgs<ExtArgs>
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
    tokenVersion?: boolean
    lastLoginAt?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }

  export type PlatformUserOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "email" | "passwordHash" | "name" | "platformTenantId" | "atsUserId" | "hrmsAuthUserId" | "role" | "isActive" | "tokenVersion" | "lastLoginAt" | "createdAt" | "updatedAt", ExtArgs["result"]["platformUser"]>
  export type PlatformUserInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    platformTenant?: boolean | PlatformUser$platformTenantArgs<ExtArgs>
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
    isSuspended: 'isSuspended',
    suspendedAt: 'suspendedAt',
    atsPlan: 'atsPlan',
    hrmsPlan: 'hrmsPlan',
    createdAt: 'createdAt',
    updatedAt: 'updatedAt'
  };

  export type PlatformTenantScalarFieldEnum = (typeof PlatformTenantScalarFieldEnum)[keyof typeof PlatformTenantScalarFieldEnum]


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
    tokenVersion: 'tokenVersion',
    lastLoginAt: 'lastLoginAt',
    createdAt: 'createdAt',
    updatedAt: 'updatedAt'
  };

  export type PlatformUserScalarFieldEnum = (typeof PlatformUserScalarFieldEnum)[keyof typeof PlatformUserScalarFieldEnum]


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
    isSuspended?: BoolFilter<"PlatformTenant"> | boolean
    suspendedAt?: DateTimeNullableFilter<"PlatformTenant"> | Date | string | null
    atsPlan?: StringFilter<"PlatformTenant"> | string
    hrmsPlan?: StringFilter<"PlatformTenant"> | string
    createdAt?: DateTimeFilter<"PlatformTenant"> | Date | string
    updatedAt?: DateTimeFilter<"PlatformTenant"> | Date | string
    users?: PlatformUserListRelationFilter
  }

  export type PlatformTenantOrderByWithRelationInput = {
    id?: SortOrder
    name?: SortOrder
    slug?: SortOrder
    atsOrgId?: SortOrderInput | SortOrder
    hrmsCompanyId?: SortOrderInput | SortOrder
    isSuspended?: SortOrder
    suspendedAt?: SortOrderInput | SortOrder
    atsPlan?: SortOrder
    hrmsPlan?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    users?: PlatformUserOrderByRelationAggregateInput
  }

  export type PlatformTenantWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    slug?: string
    atsOrgId?: string
    hrmsCompanyId?: string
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
  }, "id" | "slug" | "atsOrgId" | "hrmsCompanyId">

  export type PlatformTenantOrderByWithAggregationInput = {
    id?: SortOrder
    name?: SortOrder
    slug?: SortOrder
    atsOrgId?: SortOrderInput | SortOrder
    hrmsCompanyId?: SortOrderInput | SortOrder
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
    isSuspended?: BoolWithAggregatesFilter<"PlatformTenant"> | boolean
    suspendedAt?: DateTimeNullableWithAggregatesFilter<"PlatformTenant"> | Date | string | null
    atsPlan?: StringWithAggregatesFilter<"PlatformTenant"> | string
    hrmsPlan?: StringWithAggregatesFilter<"PlatformTenant"> | string
    createdAt?: DateTimeWithAggregatesFilter<"PlatformTenant"> | Date | string
    updatedAt?: DateTimeWithAggregatesFilter<"PlatformTenant"> | Date | string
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
    tokenVersion?: IntFilter<"PlatformUser"> | number
    lastLoginAt?: DateTimeNullableFilter<"PlatformUser"> | Date | string | null
    createdAt?: DateTimeFilter<"PlatformUser"> | Date | string
    updatedAt?: DateTimeFilter<"PlatformUser"> | Date | string
    platformTenant?: XOR<PlatformTenantNullableScalarRelationFilter, PlatformTenantWhereInput> | null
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
    tokenVersion?: SortOrder
    lastLoginAt?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    platformTenant?: PlatformTenantOrderByWithRelationInput
  }

  export type PlatformUserWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    email?: string
    atsUserId?: string
    hrmsAuthUserId?: string
    AND?: PlatformUserWhereInput | PlatformUserWhereInput[]
    OR?: PlatformUserWhereInput[]
    NOT?: PlatformUserWhereInput | PlatformUserWhereInput[]
    passwordHash?: StringFilter<"PlatformUser"> | string
    name?: StringFilter<"PlatformUser"> | string
    platformTenantId?: StringNullableFilter<"PlatformUser"> | string | null
    role?: StringFilter<"PlatformUser"> | string
    isActive?: BoolFilter<"PlatformUser"> | boolean
    tokenVersion?: IntFilter<"PlatformUser"> | number
    lastLoginAt?: DateTimeNullableFilter<"PlatformUser"> | Date | string | null
    createdAt?: DateTimeFilter<"PlatformUser"> | Date | string
    updatedAt?: DateTimeFilter<"PlatformUser"> | Date | string
    platformTenant?: XOR<PlatformTenantNullableScalarRelationFilter, PlatformTenantWhereInput> | null
  }, "id" | "email" | "atsUserId" | "hrmsAuthUserId">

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
    tokenVersion?: IntWithAggregatesFilter<"PlatformUser"> | number
    lastLoginAt?: DateTimeNullableWithAggregatesFilter<"PlatformUser"> | Date | string | null
    createdAt?: DateTimeWithAggregatesFilter<"PlatformUser"> | Date | string
    updatedAt?: DateTimeWithAggregatesFilter<"PlatformUser"> | Date | string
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
    isSuspended?: boolean
    suspendedAt?: Date | string | null
    atsPlan?: string
    hrmsPlan?: string
    createdAt?: Date | string
    updatedAt?: Date | string
    users?: PlatformUserCreateNestedManyWithoutPlatformTenantInput
  }

  export type PlatformTenantUncheckedCreateInput = {
    id?: string
    name: string
    slug: string
    atsOrgId?: string | null
    hrmsCompanyId?: string | null
    isSuspended?: boolean
    suspendedAt?: Date | string | null
    atsPlan?: string
    hrmsPlan?: string
    createdAt?: Date | string
    updatedAt?: Date | string
    users?: PlatformUserUncheckedCreateNestedManyWithoutPlatformTenantInput
  }

  export type PlatformTenantUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    atsOrgId?: NullableStringFieldUpdateOperationsInput | string | null
    hrmsCompanyId?: NullableStringFieldUpdateOperationsInput | string | null
    isSuspended?: BoolFieldUpdateOperationsInput | boolean
    suspendedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    atsPlan?: StringFieldUpdateOperationsInput | string
    hrmsPlan?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    users?: PlatformUserUpdateManyWithoutPlatformTenantNestedInput
  }

  export type PlatformTenantUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    atsOrgId?: NullableStringFieldUpdateOperationsInput | string | null
    hrmsCompanyId?: NullableStringFieldUpdateOperationsInput | string | null
    isSuspended?: BoolFieldUpdateOperationsInput | boolean
    suspendedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    atsPlan?: StringFieldUpdateOperationsInput | string
    hrmsPlan?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    users?: PlatformUserUncheckedUpdateManyWithoutPlatformTenantNestedInput
  }

  export type PlatformTenantCreateManyInput = {
    id?: string
    name: string
    slug: string
    atsOrgId?: string | null
    hrmsCompanyId?: string | null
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
    isSuspended?: BoolFieldUpdateOperationsInput | boolean
    suspendedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    atsPlan?: StringFieldUpdateOperationsInput | string
    hrmsPlan?: StringFieldUpdateOperationsInput | string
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
    tokenVersion?: number
    lastLoginAt?: Date | string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    platformTenant?: PlatformTenantCreateNestedOneWithoutUsersInput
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
    tokenVersion?: number
    lastLoginAt?: Date | string | null
    createdAt?: Date | string
    updatedAt?: Date | string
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
    tokenVersion?: IntFieldUpdateOperationsInput | number
    lastLoginAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    platformTenant?: PlatformTenantUpdateOneWithoutUsersNestedInput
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
    tokenVersion?: IntFieldUpdateOperationsInput | number
    lastLoginAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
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
    tokenVersion?: IntFieldUpdateOperationsInput | number
    lastLoginAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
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

  export type PlatformUserOrderByRelationAggregateInput = {
    _count?: SortOrder
  }

  export type PlatformTenantCountOrderByAggregateInput = {
    id?: SortOrder
    name?: SortOrder
    slug?: SortOrder
    atsOrgId?: SortOrder
    hrmsCompanyId?: SortOrder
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
    isSuspended?: SortOrder
    suspendedAt?: SortOrder
    atsPlan?: SortOrder
    hrmsPlan?: SortOrder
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

  export type PlatformUserUncheckedCreateNestedManyWithoutPlatformTenantInput = {
    create?: XOR<PlatformUserCreateWithoutPlatformTenantInput, PlatformUserUncheckedCreateWithoutPlatformTenantInput> | PlatformUserCreateWithoutPlatformTenantInput[] | PlatformUserUncheckedCreateWithoutPlatformTenantInput[]
    connectOrCreate?: PlatformUserCreateOrConnectWithoutPlatformTenantInput | PlatformUserCreateOrConnectWithoutPlatformTenantInput[]
    createMany?: PlatformUserCreateManyPlatformTenantInputEnvelope
    connect?: PlatformUserWhereUniqueInput | PlatformUserWhereUniqueInput[]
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

  export type PlatformTenantCreateNestedOneWithoutUsersInput = {
    create?: XOR<PlatformTenantCreateWithoutUsersInput, PlatformTenantUncheckedCreateWithoutUsersInput>
    connectOrCreate?: PlatformTenantCreateOrConnectWithoutUsersInput
    connect?: PlatformTenantWhereUniqueInput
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
    tokenVersion?: number
    lastLoginAt?: Date | string | null
    createdAt?: Date | string
    updatedAt?: Date | string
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
    tokenVersion?: number
    lastLoginAt?: Date | string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type PlatformUserCreateOrConnectWithoutPlatformTenantInput = {
    where: PlatformUserWhereUniqueInput
    create: XOR<PlatformUserCreateWithoutPlatformTenantInput, PlatformUserUncheckedCreateWithoutPlatformTenantInput>
  }

  export type PlatformUserCreateManyPlatformTenantInputEnvelope = {
    data: PlatformUserCreateManyPlatformTenantInput | PlatformUserCreateManyPlatformTenantInput[]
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
    tokenVersion?: IntFilter<"PlatformUser"> | number
    lastLoginAt?: DateTimeNullableFilter<"PlatformUser"> | Date | string | null
    createdAt?: DateTimeFilter<"PlatformUser"> | Date | string
    updatedAt?: DateTimeFilter<"PlatformUser"> | Date | string
  }

  export type PlatformTenantCreateWithoutUsersInput = {
    id?: string
    name: string
    slug: string
    atsOrgId?: string | null
    hrmsCompanyId?: string | null
    isSuspended?: boolean
    suspendedAt?: Date | string | null
    atsPlan?: string
    hrmsPlan?: string
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type PlatformTenantUncheckedCreateWithoutUsersInput = {
    id?: string
    name: string
    slug: string
    atsOrgId?: string | null
    hrmsCompanyId?: string | null
    isSuspended?: boolean
    suspendedAt?: Date | string | null
    atsPlan?: string
    hrmsPlan?: string
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type PlatformTenantCreateOrConnectWithoutUsersInput = {
    where: PlatformTenantWhereUniqueInput
    create: XOR<PlatformTenantCreateWithoutUsersInput, PlatformTenantUncheckedCreateWithoutUsersInput>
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
    isSuspended?: BoolFieldUpdateOperationsInput | boolean
    suspendedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    atsPlan?: StringFieldUpdateOperationsInput | string
    hrmsPlan?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PlatformTenantUncheckedUpdateWithoutUsersInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    atsOrgId?: NullableStringFieldUpdateOperationsInput | string | null
    hrmsCompanyId?: NullableStringFieldUpdateOperationsInput | string | null
    isSuspended?: BoolFieldUpdateOperationsInput | boolean
    suspendedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    atsPlan?: StringFieldUpdateOperationsInput | string
    hrmsPlan?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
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
    tokenVersion?: number
    lastLoginAt?: Date | string | null
    createdAt?: Date | string
    updatedAt?: Date | string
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
    tokenVersion?: IntFieldUpdateOperationsInput | number
    lastLoginAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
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
    tokenVersion?: IntFieldUpdateOperationsInput | number
    lastLoginAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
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
    tokenVersion?: IntFieldUpdateOperationsInput | number
    lastLoginAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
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