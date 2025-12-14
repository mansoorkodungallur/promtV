import passport from 'passport';
import { Strategy as JwtStrategy, ExtractJwt } from 'passport-jwt';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { Strategy as GitHubStrategy } from 'passport-github2';
import prisma from './database';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

passport.use(
  new JwtStrategy(
    {
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: JWT_SECRET,
    },
    async (payload, done) => {
      try {
        const user = await prisma.user.findUnique({
          where: { id: payload.id },
          select: {
            id: true,
            email: true,
            name: true,
            avatarUrl: true,
            role: true,
            emailVerified: true,
          },
        });

        if (user) {
          return done(null, user);
        }
        return done(null, false);
      } catch (error) {
        return done(error, false);
      }
    }
  )
);

if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL: process.env.GOOGLE_CALLBACK_URL,
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          let user = await prisma.user.findUnique({
            where: { googleId: profile.id },
          });

          if (!user) {
            user = await prisma.user.findUnique({
              where: { email: profile.emails?.[0]?.value },
            });

            if (user) {
              user = await prisma.user.update({
                where: { id: user.id },
                data: { googleId: profile.id },
              });
            } else {
              user = await prisma.user.create({
                data: {
                  googleId: profile.id,
                  email: profile.emails?.[0]?.value || '',
                  name: profile.displayName,
                  avatarUrl: profile.photos?.[0]?.value,
                  emailVerified: true,
                },
              });

              await prisma.userPreferences.create({
                data: { userId: user.id },
              });
            }
          }

          return done(null, user);
        } catch (error) {
          return done(error as Error, undefined);
        }
      }
    )
  );
}

if (process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET) {
  passport.use(
    new GitHubStrategy(
      {
        clientID: process.env.GITHUB_CLIENT_ID,
        clientSecret: process.env.GITHUB_CLIENT_SECRET,
        callbackURL: process.env.GITHUB_CALLBACK_URL,
        scope: ['user:email'],
      },
      async (accessToken: string, refreshToken: string, profile: any, done: any) => {
        try {
          let user = await prisma.user.findUnique({
            where: { githubId: profile.id },
          });

          if (!user) {
            const email = profile.emails?.[0]?.value || `${profile.username}@github.user`;
            user = await prisma.user.findUnique({
              where: { email },
            });

            if (user) {
              user = await prisma.user.update({
                where: { id: user.id },
                data: { githubId: profile.id },
              });
            } else {
              user = await prisma.user.create({
                data: {
                  githubId: profile.id,
                  email,
                  name: profile.displayName || profile.username,
                  avatarUrl: profile.photos?.[0]?.value,
                  emailVerified: true,
                },
              });

              await prisma.userPreferences.create({
                data: { userId: user.id },
              });
            }
          }

          return done(null, user);
        } catch (error) {
          return done(error as Error, undefined);
        }
      }
    )
  );
}

export default passport;
