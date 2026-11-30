import { hrefFor } from "../router";

export function NotFound({ message }: { message: string }) {
  return (
    <div>
      <p>{message}</p>
      <p>
        <a href={hrefFor({ name: "home" })}>Back to all recipes</a>
      </p>
    </div>
  );
}
