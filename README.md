## Instructions to setup the project

> Make sure you are logged in with required permission on AWS CLI

`aws sso login`

### To deploy the application

- **region is hardcoded as ap-south-1 in the serverless.yml file, we can make it configurable as well using params or env variables**
- Project was built with Node's v23
- `npm install`
- `sls deploy`

### Once deployed

#### Make sure to set following env variables

- export USER_POOL_ID=your-pool-id (find this on AWS console after successfully deploying the application)
- export USER_POOL_CLIENT_ID=your-client-id (find this on AWS console after successfully deploying the application)
- export COGNITO_USERNAME=your-email@example.com
- export COGNITO_TEMP_PASSWORD=TempPass123!
- export COGNITO_NEW_PASSWORD=NewPass123!
- Use `createUser.sh` script to create a user with a password in cognito, run with `sh createUser.sh`
- Use `getToken.sh` to get a token to test the APIs, run with `sh getToken.sh`

### Summary

Here’s a brief on the design decisions:

1. Authentication & Authorization
   Uses AWS Cognito for user authentication.
   Each request extracts userId from the Cognito JWT (sub claim).
   All CRUD operations are scoped to the authenticated user, ensuring data isolation.
2. Data Modeling
   DynamoDB table uses userId as partition key and taskId as sort key.
   All queries and mutations require both keys, enforcing per-user data partitioning.
   No sensitive user data (like userId) is returned in API responses.
3. Validation
   Input validation is handled using Joi schemas.
   Validation is centralized and reused across handlers for consistency and maintainability.
   API returns clear error messages for invalid input, unauthorized access, and not found resources.
4. Repository Pattern
   Data access logic is abstracted in a repository layer (TaskRepositoryImpl).
   This enables easier unit testing, future extensibility (e.g., caching), and separation of concerns.
5. Service Layer
   I could've create a service layer, but since the transformations in the Repository layer aren't too much (and this is a relatively simple App I've opted out of creating a service layer). Adding it would've made repository layer much cleaner.
6. Pagination
   DynamoDB pagination is implemented using limit and nextToken query parameters.
   Pagination tokens are base64-encoded for safe transmission.
7. Error Handling
   Consistent error handling with custom error classes (ValidationError, UnAuthorizedError, NotFoundError).
   HTTP status codes are mapped appropriately (400, 401, 404, 500).
8. Extensibility
   The design supports easy addition of new features (e.g., filtering, new fields, business rules).
   The repository and service layers can be swapped or extended without changing handler logic.
