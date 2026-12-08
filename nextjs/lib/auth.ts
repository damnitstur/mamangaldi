import { NextAuthOptions } from "next-auth"
import CredentialsProvider from "next-auth/providers/credentials"
import bcrypt from "bcryptjs"

/**
 * NextAuth configuration \u2014 DB-free.
 * Admin login di Next.js hanya untuk operasi Algolia (index/re-index).
 * Login utama admin ada di Laravel.
 * Set ADMIN_EMAIL dan ADMIN_PASSWORD_HASH di env untuk aktifkan.
 */
export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null
        }

        const adminEmail = process.env.ADMIN_EMAIL || "admin@mamangaldi.com"
        const adminPasswordHash = process.env.ADMIN_PASSWORD_HASH || ""

        // Jika ada hash di env, verifikasi dengan bcrypt
        if (adminPasswordHash) {
          const isValid = await bcrypt.compare(credentials.password, adminPasswordHash)
          if (credentials.email === adminEmail && isValid) {
            return {
              id: "admin",
              email: adminEmail,
              name: "Admin",
              role: "admin",
              avatar: null,
            }
          }
          return null
        }

        // Fallback: ADMIN_PASSWORD plain (tidak direkomendasikan untuk production)
        const adminPassword = process.env.ADMIN_PASSWORD || ""
        if (adminPassword && credentials.email === adminEmail && credentials.password === adminPassword) {
          return {
            id: "admin",
            email: adminEmail,
            name: "Admin",
            role: "admin",
            avatar: null,
          }
        }

        return null
      }
    })
  ],
  session: {
    strategy: "jwt",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = (user as any).role
        token.avatar = (user as any).avatar
      }
      return token
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.sub!
        session.user.role = token.role
        session.user.avatar = token.avatar as string | null
      }
      return session
    },
  },
  pages: {
    signIn: "/auth/login",
  },
}