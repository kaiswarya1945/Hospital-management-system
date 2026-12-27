import React from "react";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "teal" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  fullWidth?: boolean;
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "primary", size = "md", fullWidth, loading, disabled, className = "", children, ...rest }, ref) => {
    const classes = [
      "shms-btn",
      `shms-btn--${variant}`,
      `shms-btn--${size}`,
      fullWidth ? "shms-btn--full" : "",
      className
    ]
      .filter(Boolean)
      .join(" ");

    return (
      <button ref={ref} className={classes} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
        {loading ? "Working…" : children}
      </button>
    );
  }
);
Button.displayName = "Button";
