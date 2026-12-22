/** A screen that fails shows a friendly page instead of nothing. */
import { Component, type ComponentChildren } from "preact";
import { Button, Card } from "../ui/kit";

interface Props {
  onHome: () => void;
  children: ComponentChildren;
}

export class SafeScreen extends Component<Props, { error: unknown }> {
  override state: { error: unknown } = { error: null };

  override componentDidCatch(error: unknown): void {
    console.error(error);
    this.setState({ error });
  }

  override render() {
    const { error } = this.state;
    if (error === null) return this.props.children;
    const no3d = /webgl/i.test(String(error));
    return (
      <div class="cd-screen cd-oops">
        <Card class="cd-oops-card">
          <h1>{no3d ? "No 3D here" : "Oh no!"}</h1>
          <p>
            {no3d
              ? "This device cannot draw the 3D game right now."
              : "Something went wrong."}{" "}
            Your players are safe.
          </p>
          <Button
            tone="green"
            size="big"
            icon="home"
            onClick={() => {
              this.setState({ error: null });
              this.props.onHome();
            }}
          >
            Home
          </Button>
          <Button icon="retry" onClick={() => location.reload()}>
            Start again
          </Button>
        </Card>
      </div>
    );
  }
}
