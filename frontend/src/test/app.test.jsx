import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { ThemeProvider } from "@primer/react";
import { AuthProvider } from "../authContext";
import ProjectRoutes from "../Routes";
import api from "../api";

function makeValidToken(userId = "user-1") {
  const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = btoa(JSON.stringify({ id: userId, exp: Math.floor(Date.now() / 1000) + 3600 }));
  return `${header}.${payload}.sig`;
}

function renderApp(initialEntries = ["/"]) {
  return render(
    <ThemeProvider colorMode="night">
      <AuthProvider>
        <MemoryRouter initialEntries={initialEntries}>
          <ProjectRoutes />
        </MemoryRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

describe("BranchNest Frontend Workflows", () => {
  it("redirects unauthenticated users to login and submits login exactly once", async () => {
    const user = userEvent.setup();
    const token = makeValidToken("u1");

    const postSpy = vi.spyOn(api, "post").mockResolvedValueOnce({
      data: { token, userId: "u1" },
    });
    vi.spyOn(api, "get").mockImplementation((url) => {
      if (url === "/repo/user/u1") return Promise.resolve({ data: { repositories: [] } });
      if (url === "/repo/all") return Promise.resolve({ data: [] });
      return Promise.resolve({ data: [] });
    });

    renderApp(["/"]);

    expect(await screen.findByText("Sign In")).toBeInTheDocument();
    expect(screen.getByAltText("BranchNest Logo")).toHaveAttribute("src", "/brand/logo.svg");
    expect(screen.getByText(/New to BranchNest\?/)).toBeInTheDocument();

    await user.type(screen.getByLabelText("Email address"), " alice@example.com ");
    await user.type(screen.getByLabelText("Password"), "secret123");
    await user.click(screen.getByRole("button", { name: "Login" }));

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledTimes(1);
    });
    expect(postSpy).toHaveBeenCalledWith("/login", {
      email: "alice@example.com",
      password: "secret123",
    });

    expect(await screen.findByText("Your repositories")).toBeInTheDocument();
  });

  it("filters dashboard repositories and clears empty search state", async () => {
    const user = userEvent.setup();
    localStorage.setItem("token", makeValidToken("u1"));
    localStorage.setItem("userId", "u1");

    vi.spyOn(api, "get").mockImplementation((url) => {
      if (url === "/repo/user/u1") {
        return Promise.resolve({
          data: {
            repositories: [
              { _id: "r1", name: "alpha-api", description: "Backend service", visibility: true },
              { _id: "r2", name: "beta-ui", description: "React frontend", visibility: false },
            ],
          },
        });
      }
      if (url === "/repo/all") {
        return Promise.resolve({
          data: [
            { _id: "r3", name: "public-lib", description: "Shared lib", owner: { _id: "u2", username: "bob" } },
          ],
        });
      }
      return Promise.resolve({ data: [] });
    });

    renderApp(["/"]);

    expect(await screen.findByText("alpha-api")).toBeInTheDocument();
    expect(screen.getByText("bob / public-lib")).toBeInTheDocument();

    const searchInput = screen.getByLabelText("Find a repository");
    await user.type(searchInput, "nope");
    expect(screen.getByText("No matching repositories")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Clear search" }));
    expect(screen.getByText("alpha-api")).toBeInTheDocument();
    expect(screen.getByText("beta-ui")).toBeInTheDocument();
  });

  it("supports starring, editing, and managing issues in RepositoryDetail", async () => {
    const user = userEvent.setup();
    localStorage.setItem("token", makeValidToken("u1"));
    localStorage.setItem("userId", "u1");

    let repoState = {
      _id: "r1",
      name: "alpha-api",
      description: "Initial desc",
      visibility: true,
      owner: { _id: "u1", username: "alice" },
      content: ["README.md"],
      starCount: 0,
      isStarred: false,
    };
    let issuesState = [
      { _id: "i1", title: "Fix auth", description: "Handle 401", status: "open" },
    ];

    vi.spyOn(api, "get").mockImplementation((url) => {
      if (url === "/repo/r1") return Promise.resolve({ data: repoState });
      if (url === "/issue/all?repositoryId=r1") return Promise.resolve({ data: issuesState });
      return Promise.resolve({ data: [] });
    });

    vi.spyOn(api, "post").mockImplementation((url, body) => {
      if (url === "/repo/r1/star") {
        repoState = { ...repoState, isStarred: true, starCount: 1 };
        return Promise.resolve({ data: { starred: true, starCount: 1 } });
      }
      if (url === "/issue/create") {
        issuesState = [
          ...issuesState,
          { _id: "i2", title: body.title, description: body.description, status: "open" },
        ];
        return Promise.resolve({ data: issuesState[1] });
      }
      return Promise.resolve({ data: {} });
    });

    vi.spyOn(api, "put").mockImplementation((url, body) => {
      if (url === "/issue/update/i1") {
        issuesState = issuesState.map((item) =>
          item._id === "i1" ? { ...item, status: body.status } : item
        );
      }
      return Promise.resolve({ data: {} });
    });

    renderApp(["/repo/r1"]);

    expect(await screen.findByText("alice / alpha-api")).toBeInTheDocument();
    expect(screen.getByText("README.md")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Star \(0\)/ }));
    expect(await screen.findByRole("button", { name: /Starred \(1\)/ })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Mark closed" }));
    expect(await screen.findByRole("button", { name: "Mark open" })).toBeInTheDocument();
  });

  it("renders Profile tabs, Starred repos, and People follow toggle", async () => {
    const user = userEvent.setup();
    localStorage.setItem("token", makeValidToken("u1"));
    localStorage.setItem("userId", "u1");

    vi.spyOn(api, "get").mockImplementation((url) => {
      if (url === "/userProfile/u1") {
        return Promise.resolve({
          data: {
            _id: "u1",
            username: "alice",
            email: "alice@example.com",
            repositories: [{ _id: "r1", name: "alpha-api", description: "API", visibility: true }],
            starRepos: [{ _id: "r3", name: "starred-lib", description: "Cool lib", visibility: true }],
            followedUsers: [],
          },
        });
      }
      if (url === "/allUsers") {
        return Promise.resolve({
          data: [
            { _id: "u1", username: "alice" },
            { _id: "u2", username: "bob" },
          ],
        });
      }
      if (url === "/user/u1/activity") {
        return Promise.resolve({
          data: [{ _id: "a1", createdAt: new Date().toISOString(), message: "Created repo" }],
        });
      }
      return Promise.resolve({ data: [] });
    });

    vi.spyOn(api, "post").mockResolvedValueOnce({ data: { following: true } });

    renderApp(["/profile"]);

    expect(await screen.findByText("alice")).toBeInTheDocument();
    expect(screen.getByAltText("BranchNest")).toHaveAttribute("src", "/brand/wordmark-dark-bg.svg");
    expect(screen.getByAltText("alice avatar")).toHaveAttribute("src", "/brand/default-avatar.svg");
    expect(screen.getByText("1 contribution in the last year")).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "Starred (1)" }));
    expect(screen.getByText("starred-lib")).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "People (1)" }));
    expect(screen.getByText("bob")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Follow" }));
    expect(await screen.findByRole("button", { name: "Unfollow" })).toBeInTheDocument();
  });

  it("handles expired token on startup and clears session cleanly", async () => {
    const expiredHeader = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }));
    const expiredPayload = btoa(JSON.stringify({ id: "u1", exp: 1000 }));
    localStorage.setItem("token", `${expiredHeader}.${expiredPayload}.sig`);
    localStorage.setItem("userId", "u1");

    renderApp(["/"]);

    expect(await screen.findByText("Sign In")).toBeInTheDocument();
    expect(screen.getByAltText("BranchNest Logo")).toHaveAttribute("src", "/brand/logo.svg");
    expect(screen.getByText(/New to BranchNest\?/)).toBeInTheDocument();
    expect(localStorage.getItem("token")).toBeNull();
    expect(localStorage.getItem("userId")).toBeNull();
  });
});
