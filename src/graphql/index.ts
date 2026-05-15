import http from 'http';
import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@as-integrations/express4';
import { ApolloServerPluginDrainHttpServer } from '@apollo/server/plugin/drainHttpServer';
import { ApolloServerPluginLandingPageLocalDefault } from '@apollo/server/plugin/landingPage/default';
import { useServer } from 'graphql-ws/use/ws';
import { makeExecutableSchema } from '@graphql-tools/schema';
import { WebSocketServer } from 'ws';
import { typeDefs } from './schema';
import { resolvers } from './resolvers';
import { createContext } from './context';
import type { Express } from 'express';
import type { GraphQLContext } from './context';

const schema = makeExecutableSchema({ typeDefs, resolvers });

export async function setupGraphQL(app: Express, httpServer: http.Server) {
  const wsServer = new WebSocketServer({
    server: httpServer,
    path: '/api/v1/graphql',
  });

  const serverCleanup = useServer(
    { schema },
    wsServer,
  );

  const server = new ApolloServer<GraphQLContext>({
    schema,
    introspection: true,
    plugins: [
      ApolloServerPluginDrainHttpServer({ httpServer }),
      {
        async serverWillStart() {
          return {
            async drainServer() {
              await serverCleanup.dispose();
            },
          };
        },
      },
      ApolloServerPluginLandingPageLocalDefault({ embed: true }),
    ],
  });

  await server.start();

  app.use(
    '/api/v1/graphql',
    expressMiddleware(server, {
      context: async ({ req }) => createContext({ req }),
    }),
  );

  return server;
}
